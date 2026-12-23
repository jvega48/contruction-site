import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Portal } from "@/lib/site";
import { sessionCookie } from "@/lib/supabase/session-cookie";

export async function createClient(portal: Portal = "staff") {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      ...sessionCookie(portal),
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // setAll called from a Server Component; ignored because
            // the proxy already refreshes the session on every request.
          }
        },
      },
    }
  );
}
