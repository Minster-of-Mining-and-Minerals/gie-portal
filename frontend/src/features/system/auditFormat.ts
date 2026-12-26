/** Plain-language names and formatting for audit log entries. */
import type { AuditEntry } from "@/redux/api/auditLogApi";

export type Tone = "add" | "update" | "delete" | "neutral" | "warn" | "bad";

export const ACTIONS: Record<string, { label: string; tone: Tone; group: string }> = {
  CREATE: { label: "Added", tone: "add", group: "Changes" },
  UPDATE: { label: "Updated", tone: "update", group: "Changes" },
  DELETE: { label: "Deleted", tone: "delete", group: "Changes" },
  LOGIN: { label: "Signed in", tone: "neutral", group: "Sign-in" },
  LOGIN_FAILED: { label: "Failed sign-in", tone: "bad", group: "Sign-in" },
  LOGOUT: { label: "Signed out", tone: "neutral", group: "Sign-in" },
  PASSWORD_CHANGED: { label: "Changed password", tone: "neutral", group: "Passwords" },
  PASSWORD_CHANGE_FAILED: { label: "Password change failed", tone: "warn", group: "Passwords" },
  PASSWORD_RESET_REQUESTED: { label: "Asked for reset code", tone: "neutral", group: "Passwords" },
  PASSWORD_RESET_FAILED: { label: "Wrong reset code", tone: "warn", group: "Passwords" },
  PASSWORD_RESET_LOCKED: { label: "Reset locked", tone: "bad", group: "Passwords" },
  PASSWORD_RESET_COMPLETED: { label: "Reset password", tone: "neutral", group: "Passwords" },
  ADMIN_PASSWORD_RESET_REQUEST: { label: "Asked for reset code", tone: "neutral", group: "Passwords" },
  ADMIN_PASSWORD_RESET_COMPLETED: { label: "Reset password", tone: "neutral", group: "Passwords" },
  ACCESS_DENIED: { label: "Refused access", tone: "bad", group: "Security" },
  EXPORT: { label: "Downloaded log", tone: "neutral", group: "Audit log" },
  RETENTION_CLEANUP: { label: "Removed old entries", tone: "neutral", group: "Audit log" },
};

export const actionInfo = (a: string) => ACTIONS[a] ?? { label: a.toLowerCase().replace(/_/g, " "), tone: "neutral" as Tone, group: "Other" };

export const TONE_CLASS: Record<Tone, string> = {
  add: "bg-[#E7F4EA] text-[#1E6B34]",
  update: "bg-[#E8EEF9] text-[#24498A]",
  delete: "bg-[#FBE9E7] text-[#A2311E]",
  neutral: "bg-[#F1F2F4] text-[#3D4752]",
  warn: "bg-[#FDF1DC] text-[#7A3E00]",
  bad: "bg-[#FBE4E4] text-[#9B1C1C]",
};

const MODEL_NAMES: Record<string, string> = {
  ServicePage: "Service or research page",
  GeoMap: "Geological map",
  UserRoles: "User role",
  RolePermission: "Role permission",
  NewsTag: "News tag",
  NewsAttachment: "News image",
  FooterSection: "Footer section",
  SocialMedia: "Social media link",
  RegionalOffice: "Regional office",
  FederalOffice: "Federal office",
  Attachment: "File",
  User: "User account",
  AuditLog: "Audit log",
  audit_logs: "Audit log",
};

/** "ServicePage" → "Service or research page"; "news" (a permission resource) → "News". */
export function modelLabel(model: string) {
  if (MODEL_NAMES[model]) return MODEL_NAMES[model];
  const w = model.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
  return w.charAt(0).toUpperCase() + w.slice(1);
}

/** One line for the entry; older entries have no stored summary. */
export function describe(e: AuditEntry) {
  if (e.summary) return e.summary;
  const name = e.record_label ? `“${e.record_label}”` : "";
  return `${actionInfo(e.action).label} ${modelLabel(e.model_name).toLowerCase()} ${name}`.trim();
}

export function who(e: AuditEntry): { name: string; detail: string } {
  if (e.user) return { name: e.user.full_name || e.user.email || "Unknown", detail: e.user.email || "" };
  if (e.user_id) return { name: "Deleted user", detail: "" };
  if (e.action === "LOGIN_FAILED" || e.action.startsWith("PASSWORD_RESET")) return { name: "Unknown person", detail: e.record_label ? `Tried ${e.record_label}` : "" };
  if (!e.ip_address) return { name: "System", detail: "Automatic or script" };
  return { name: "Visitor", detail: "Not signed in" };
}

/** "Chrome on Windows" from a user-agent string. */
export function browserName(ua: string | null | undefined) {
  if (!ua) return "";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : ua.split(/[/ ]/)[0];
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad/.test(ua)
        ? "iOS"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}

export const ipLabel = (ip: string | null | undefined) => (!ip ? "" : ip === "::1" || ip === "127.0.0.1" ? "This server" : ip);

const rtf = typeof Intl !== "undefined" ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }) : null;

/** "5 minutes ago", "yesterday"; past a week, the date. */
export function relativeTime(iso: string, now = Date.now()) {
  const t = new Date(iso).getTime();
  const s = Math.round((t - now) / 1000);
  const abs = Math.abs(s);
  if (!rtf || abs >= 7 * 86400) return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  if (abs < 45) return "just now";
  if (abs < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(s / 3600), "hour");
  return rtf.format(Math.round(s / 86400), "day");
}

export const exactTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const fieldLabel = (k: string) => {
  const w = k.replace(/_id$/, "").replace(/_/g, " ");
  return w.charAt(0).toUpperCase() + w.slice(1);
};
