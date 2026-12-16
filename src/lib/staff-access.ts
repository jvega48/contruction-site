import type { User as AuthUser } from "@supabase/supabase-js";

/**
 * Who may use the staff console, and with which role.
 *
 * STAFF_ACCESS (server-only env var) lists the approved Google accounts:
 *   STAFF_ACCESS="person.one@example.com=ADMINISTRATOR, person.two@example.com=OFFICE_MANAGER"
 *
 * Anyone not on this list is refused on the server, whatever the URL or API
 * they use. The role here is the source of truth: it is written to the
 * user's record at each sign-in.
 *
 * Two ways to prove the email belongs to the person:
 * - a Google sign-in whose email Google has verified, or
 * - an email + password account that an administrator provisioned with
 *   scripts/provision-staff.mjs. That script sets app_metadata.jlrr_staff,
 *   which only the server (service-role key) can write, so an account someone
 *   registers for themselves through Supabase's public sign-up API is refused
 *   even if its email is on the list.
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

/**
 * An email + password account created by an administrator (provision script):
 * confirmed email, an "email" identity for that same address, and the
 * server-only app_metadata.jlrr_staff marker.
 */
export function isProvisionedPasswordAccount(user: Pick<AuthUser, "email" | "email_confirmed_at" | "identities" | "app_metadata">): boolean {
  if (!user.email || !user.email_confirmed_at) return false;
  if ((user.app_metadata as Record<string, unknown> | undefined)?.jlrr_staff !== true) return false;
  const identity = (user.identities ?? []).find((i) => i.provider === "email");
  if (!identity) return false;
  const data = (identity.identity_data ?? {}) as { email?: string };
  return (data.email ?? "").toLowerCase() === user.email.toLowerCase();
}

/**
 * True while an administrator-issued temporary password has not yet been
 * replaced by the person's own. Stored in app_metadata, which users cannot
 * change from the browser; cleared only by the server after a successful
 * password change.
 */
export function mustChangePassword(user: Pick<AuthUser, "app_metadata">): boolean {
  return (user.app_metadata as Record<string, unknown> | undefined)?.must_change_password === true;
}

export type StaffAccess =
  | { ok: true; email: string; role: StaffRole }
  | { ok: false; reason: "not_verified" | "not_listed" };

export function checkStaffAccess(
  user: Pick<AuthUser, "email" | "email_confirmed_at" | "identities" | "app_metadata">,
  list = staffAccessList(),
): StaffAccess {
  if (!isVerifiedGoogleIdentity(user) && !isProvisionedPasswordAccount(user)) return { ok: false, reason: "not_verified" };
  const email = user.email!.toLowerCase();
  const role = list.get(email);
  if (!role) return { ok: false, reason: "not_listed" };
  return { ok: true, email, role };
}

export const ACCESS_DENIED_MESSAGE =
  "This account is not authorized for the JLRR Construction staff console.";
