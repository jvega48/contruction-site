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
