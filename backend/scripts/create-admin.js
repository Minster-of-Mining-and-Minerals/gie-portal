/**
 * Creates a Super Admin account, or resets its password if the email already exists.
 *
 *   node scripts/create-admin.js <email> [full name]
 *   (on the server: ./deploy.sh create-admin <email> "Full Name")
 *
 * The password is ADMIN_PASSWORD when set, otherwise a random one printed once.
 * The person is asked to choose their own password at first sign-in.
 */
require("dotenv").config({ quiet: true });
const crypto = require("crypto");
const bcrypt = require("bcrypt");
const db = require("../models");

const ROLE = "Super Admin";

async function main() {
  const [email, ...nameParts] = process.argv.slice(2);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Usage: node scripts/create-admin.js <email> ["Full Name"]');
    process.exit(2);
  }
  const fullName = nameParts.join(" ").trim() || "GIE Administrator";
  const password = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString("base64url");
  if (password.length < 8) throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
  const hash = await bcrypt.hash(password, 10);

  await db.sequelize.transaction(async (transaction) => {
    const o = { transaction };
    const [role] = await db.Role.findOrCreate({
      where: { name: ROLE },
      defaults: { name: ROLE, description: "Full access to all resources and actions.", is_active: true },
      ...o,
    });

    // Give the role every permission it doesn't have yet.
    const permissions = await db.Permission.findAll({ attributes: ["permission_id"], ...o });
    const linked = new Set((await db.RolePermission.findAll({ where: { role_id: role.role_id }, attributes: ["permission_id"], ...o })).map((r) => r.permission_id));
    const missing = permissions.filter((p) => !linked.has(p.permission_id)).map((p) => ({ role_id: role.role_id, permission_id: p.permission_id, is_active: true }));
    if (missing.length) await db.RolePermission.bulkCreate(missing, o);

    let user = await db.User.findOne({ where: { email }, ...o });
    const existed = !!user;
    if (user) {
      await user.update({ password: hash, is_active: true, is_first_logged_in: true, password_changed_at: new Date() }, { ...o, audit: false });
    } else {
      user = await db.User.create({ full_name: fullName, email, password: hash, is_active: true, is_first_logged_in: true }, o);
    }
    const hasRole = await db.UserRoles.findOne({ where: { user_id: user.user_id, role_id: role.role_id }, ...o });
    if (!hasRole) await db.UserRoles.create({ user_id: user.user_id, role_id: role.role_id, is_active: true }, o);

    console.log("");
    console.log(existed ? "Password reset for the existing account:" : "Super Admin account created:");
    console.log(`  Email:    ${email}`);
    console.log(`  Password: ${process.env.ADMIN_PASSWORD ? "(the ADMIN_PASSWORD you gave)" : password}`);
    console.log(`  Role:     ${ROLE} (${permissions.length} permissions)`);
    console.log("  You'll be asked to choose a new password at first sign-in.");
    console.log("");
  });
}

main()
  .catch((e) => {
    console.error("Could not create the admin account:", e.message);
    process.exitCode = 1;
  })
  .finally(() => db.sequelize.close());
