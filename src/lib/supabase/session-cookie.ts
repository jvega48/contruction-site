import type { Portal } from "@/lib/site";

/**
 * Staff keep Supabase's default cookie, so existing staff sessions are
 * untouched. Customers get their own, so the admin console never reads a
 * customer's session and the portal never reads a staff member's.
 */
export const CUSTOMER_COOKIE = "jlrr-customer-auth";

export function sessionCookie(portal: Portal) {
  return portal === "customer" ? { cookieOptions: { name: CUSTOMER_COOKIE } } : {};
}
