/**
 * Canonical public URL of the site, e.g. https://jlrrconstruction.com.
 *
 * Read from NEXT_PUBLIC_SITE_URL (inlined at build time, so changing it on
 * Vercel requires a redeploy). Trailing slashes are stripped so callers can
 * always append a path that starts with "/".
 */
const DEV_FALLBACK = "http://localhost:3000";

export function siteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (!raw) return DEV_FALLBACK;
  // Tolerate a bare host ("example.com"): new URL() would throw at build time.
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

export function absoluteUrl(path: string): string {
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

/** The two sign-ins. Each keeps its own session cookie, so one never replaces or ends the other. */
export type Portal = "staff" | "customer";

/** Which sign-in a page belongs to. */
export function portalOf(path: string): Portal {
  return /^\/(portal|auth\/client)(?=[/?#]|$)/.test(path) ? "customer" : "staff";
}

/** Where to go after customer sign-in: customer portal pages only, never staff pages or other sites. */
export function customerPath(value: string | null | undefined): string {
  try {
    const base = "http://portal.invalid";
    const url = new URL(value ?? "", base);
    if (url.origin === base && /^\/portal(\/|$)/.test(url.pathname)) return url.pathname + url.search;
  } catch {
    // not a usable path
  }
  return "/portal";
}

/** Where to go after staff sign-in: never a customer page. */
export function staffPath(value: string | null | undefined): string {
  const path = safeRedirectPath(value, "/admin");
  return portalOf(path) === "customer" ? "/admin" : path;
}

/**
 * Accepts only same-site relative paths ("/portal", "/auth/update-password").
 * Anything else, including "//evil.com", "/\\evil.com", "https://evil.com"
 * or "@evil.com", falls back, so redirect targets taken from a query string
 * or form field can never send a user to another site.
 */
export function safeRedirectPath(value: string | null | undefined, fallback = "/portal"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
