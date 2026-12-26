const { User, Role, RolePermission, Permission } = require("../../models");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { sendEmail } = require("../../utils/sendEmail");
const { Op } = require("sequelize");
const { writeAudit } = require("../../utils/audit");

/** Sign-in and password events for the audit log. `who` is a user, or the email that was tried. */
const authEvent = (action, who, summary, status = "success") =>
  writeAudit({
    user_id: who && typeof who === "object" ? who.user_id : null,
    action,
    model_name: "User",
    record_id: who && typeof who === "object" ? who.user_id : "-",
    record_label: String((who && typeof who === "object" ? who.full_name || who.email : who) || "").slice(0, 255) || null,
    summary,
    status,
  });

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      where: { email },
    });

    if (!user) {
      await authEvent("LOGIN_FAILED", email, "Failed sign-in: no account with this email", "failed");
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (!user.is_active) {
      await authEvent("LOGIN_FAILED", user, "Failed sign-in: the account is turned off", "failed");
      return res.status(403).json({ message: "User is inactive" });
    }

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      await authEvent("LOGIN_FAILED", user, "Failed sign-in: wrong password", "failed");
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // ===== Generate JWT Token (Lightweight) =====
    const token = jwt.sign(
      {
        user_id: user.user_id,
        email: user.email,
        name: user.full_name,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    // Update last login
    await User.update(
      { last_login_at: new Date() },
      { where: { user_id: user.user_id }, audit: false }
    );
    await authEvent("LOGIN", user, "Signed in");

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      data: {
        user: {
          user_id: user.user_id,
          full_name: user.full_name,
          email: user.email,
          phone_number: user.phone_number,
          profile_image: user.profile_image,
          is_first_logged_in: user.is_first_logged_in,
        },
      },
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

// Logout (token invalidation example using a blacklist)
const logout = async (req, res) => {
  try {
    // The token is only read to name who signed out; signing out works without it.
    const token = (req.headers.authorization || "").split(" ")[1];
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        await authEvent("LOGOUT", { user_id: decoded.user_id, full_name: decoded.name, email: decoded.email }, "Signed out");
      } catch {
        /* expired or invalid token: nothing to record */
      }
    }
    res.status(200).json({ message: "Logout successful" });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

const requestOTP = async (req, res) => {
  try {
    const { email } = req.body;
    // Include roles to check if Super Admin
    const user = await User.findOne({ 
      where: { email, is_active: true },
      include: [{
        model: Role,
        as: "roles"
      }]
    });

    if (!user) {
      await authEvent("PASSWORD_RESET_REQUESTED", email, "Asked for a password reset code: no active account with this email", "failed");
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Rate Limiting Check
    if (user.reset_password_lock_until && user.reset_password_lock_until > new Date()) {
      await authEvent("PASSWORD_RESET_REQUESTED", user, "Asked for a password reset code while locked out", "failed");
      return res.status(429).json({ success: false, message: "Too many attempts. Please try again later." });
    }

    let attempts = user.reset_password_attempts || 0;
    if (attempts >= 5) {
      // Lock for 1 hour
      await user.update({
        reset_password_lock_until: new Date(Date.now() + 60 * 60 * 1000)
      }, { audit: false });
      await authEvent("PASSWORD_RESET_LOCKED", user, "Too many password reset requests: locked for 1 hour", "failed");
      return res.status(429).json({ success: false, message: "Too many attempts. Account locked for 1 hour." });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    const hashedOtp = await bcrypt.hash(otp, 10);

    await user.update({
      reset_password_otp: hashedOtp,
      reset_password_otp_expires: expiry,
      reset_password_attempts: attempts + 1,
    }, { audit: false });

    // Check if admin
    const isAdmin = user.email === "admin@gmail.com" || user.roles.some(r => r.name === "Super Admin");
    let targetEmail = email;
    let subject = "Password Reset OTP";
    let text = `Your OTP for password reset is: ${otp}. It will expire in 5 minutes.`;

    if (isAdmin) {
      targetEmail = "momsystemsupport@gmail.com";
      text = `Admin password reset request detected.\nUse this OTP to reset the administrator account password: ${otp}\nIt will expire in 5 minutes.`;
      
    }
    await authEvent("PASSWORD_RESET_REQUESTED", user, isAdmin ? "Asked for a password reset code (sent to system support)" : "Asked for a password reset code");

    // Send email
    await sendEmail(targetEmail, subject, text);

    res.status(200).json({ success: true, message: "OTP sent successfully" });
  } catch (error) {
    console.error("Request OTP error:", error);
    res.status(500).json({ success: false, message: "Failed to send OTP", error: error.message });
  }
};

const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const user = await User.findOne({
      where: {
        email,
        reset_password_otp_expires: { [Op.gt]: new Date() },
      },
    });

    if (!user || !user.reset_password_otp) {
      await authEvent("PASSWORD_RESET_FAILED", user || email, "Entered an expired or unknown password reset code", "failed");
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    const isValid = await bcrypt.compare(otp, user.reset_password_otp);
    if (!isValid) {
      await authEvent("PASSWORD_RESET_FAILED", user, "Entered a wrong password reset code", "failed");
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    res.status(200).json({ success: true, message: "OTP verified successfully" });
  } catch (error) {
    console.error("Verify OTP error:", error);
    res.status(500).json({ success: false, message: "Failed to verify OTP", error: error.message });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    const user = await User.findOne({
      where: {
        email,
        reset_password_otp_expires: { [Op.gt]: new Date() },
      },
      include: [{
        model: Role,
        as: "roles"
      }]
    });

    if (!user || !user.reset_password_otp) {
      await authEvent("PASSWORD_RESET_FAILED", user || email, "Tried to reset the password with an expired or unknown code", "failed");
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    const isValid = await bcrypt.compare(otp, user.reset_password_otp);
    if (!isValid) {
      await authEvent("PASSWORD_RESET_FAILED", user, "Tried to reset the password with a wrong code", "failed");
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await user.update({
      password: hashedPassword,
      reset_password_otp: null,
      reset_password_otp_expires: null,
      reset_password_attempts: 0,
      reset_password_lock_until: null,
      is_first_logged_in: false,
      password_changed_at: new Date(),
      updated_at: new Date(),
    }, { audit: false });

    await authEvent("PASSWORD_RESET_COMPLETED", user, "Reset the password with a reset code");

    res.status(200).json({ success: true, message: "Password reset successfully" });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ success: false, message: "Failed to reset password", error: error.message });
  }
};

module.exports = { login, logout, requestOTP, verifyOTP, resetPassword };
