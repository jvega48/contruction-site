import type { User as AuthUser } from "@supabase/supabase-js";

/**
 * Who may use the staff console, and with which role.
 *
 * STAFF_ACCESS (server-only env var) lists the approved Google accounts:
 *   STAFF_ACCESS="person.one@example.com=ADMINISTRATOR, person.two@example.com=OFFICE_MANAGER"
 *
 * Anyone not on this list is refused on the server, whatever the URL or API
 * they use. Only verified Google identities are accepted. The role here is
 * the source of truth: it is written to the user's record at each sign-in.
 */

export const STAFF_ROLE_NAMES = [
  "ADMINISTRATOR",
  "OFFICE_MANAGER",
  "PROJECT_MANAGER",
  "ESTIMATOR",
  "FOREMAN",
  "EMPLOYEE",
] as const;
export type StaffRole = (typeof STAFF_ROLE_NAMES)[number];

export function staffAccessList(raw = process.env.STAFF_ACCESS ?? ""): Map<string, StaffRole> {
  const map = new Map<string, StaffRole>();
  for (const part of raw.split(/[,;\n]/)) {
    const [emailRaw, roleRaw] = part.split("=").map((s) => s?.trim());
    if (!emailRaw || !roleRaw) continue;
    const email = emailRaw.toLowerCase();
    const role = roleRaw.toUpperCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
    if (!(STAFF_ROLE_NAMES as readonly string[]).includes(role)) continue;
    map.set(email, role as StaffRole);
  }
  return map;
}

/** A Google sign-in whose email Google has verified. */
export function isVerifiedGoogleIdentity(user: Pick<AuthUser, "email" | "email_confirmed_at" | "identities" | "app_metadata">): boolean {
  if (!user.email || !user.email_confirmed_at) return false;
  const google = (user.identities ?? []).find((i) => i.provider === "google");
  if (!google) return false;
  const data = (google.identity_data ?? {}) as { email?: string; email_verified?: boolean };
  if (data.email_verified !== true) return false;
  return (data.email ?? "").toLowerCase() === user.email.toLowerCase();
}

export type StaffAccess =
  | { ok: true; email: string; role: StaffRole }
  | { ok: false; reason: "not_google" | "not_listed" };

export function checkStaffAccess(
  user: Pick<AuthUser, "email" | "email_confirmed_at" | "identities" | "app_metadata">,
  list = staffAccessList(),
): StaffAccess {
  if (!isVerifiedGoogleIdentity(user)) return { ok: false, reason: "not_google" };
  const email = user.email!.toLowerCase();
  const role = list.get(email);
  if (!role) return { ok: false, reason: "not_listed" };
  return { ok: true, email, role };
}

export const ACCESS_DENIED_MESSAGE =
  "This Google account is not authorized for the JLRR Construction staff console.";
