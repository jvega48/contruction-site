/**
 * Whether real Supabase auth credentials are configured. Lets the proxy
 * and session helpers skip calling Supabase entirely on a deploy that
 * intentionally omits auth (marketing site + REST API only) instead of
 * throwing on every request.
 */
export function isAuthConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && anonKey && !url.includes("your-project.supabase.co"));
}

/**
 * Local development only: sign in to the staff console as an existing staff
 * user without Supabase, so the admin can be exercised on a developer's
 * machine. Honoured only under `next dev` (NODE_ENV=development), never on
 * Vercel and never when real auth is configured. Production builds
 * (`next build`/`next start`) always run with NODE_ENV=production.
 */
export function devAdminEmail(): string | null {
  if (process.env.NODE_ENV !== "development") return null;
  if (process.env.VERCEL) return null;
  if (isAuthConfigured()) return null;
  const email = process.env.DEV_ADMIN_EMAIL?.trim();
  return email ? email : null;
}
