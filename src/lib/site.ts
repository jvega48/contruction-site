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
