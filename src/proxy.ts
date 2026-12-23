import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { portalOf } from "@/lib/site";
import { sessionCookie } from "@/lib/supabase/session-cookie";
import { devAdminEmail, isAuthConfigured } from "@/lib/auth-config";

export async function proxy(request: NextRequest) {
  const isPortalRoute = request.nextUrl.pathname.startsWith("/portal");
  const isAdminRoute = request.nextUrl.pathname.startsWith("/admin");
  const isEmployeeRoute = request.nextUrl.pathname.startsWith("/employee");

  // Local development sign-in (see devAdminEmail): the staff console only.
  if (devAdminEmail() && isAdminRoute) {
    return NextResponse.next({ request });
  }

  if (!isAuthConfigured()) {
    const isAuthRoute =
      request.nextUrl.pathname.startsWith("/auth") &&
      request.nextUrl.pathname !== "/auth/not-configured";
    if (isPortalRoute || isAdminRoute || isEmployeeRoute || isAuthRoute) {
      return NextResponse.redirect(new URL("/auth/not-configured", request.url));
    }
    return NextResponse.next({ request });
  }

  // The two-factor page is shared; where it leads says whose sign-in it is.
  const portal = portalOf(
    request.nextUrl.pathname === "/auth/mfa-challenge"
      ? (request.nextUrl.searchParams.get("redirectTo") ?? "/portal")
      : request.nextUrl.pathname
  );

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      ...sessionCookie(portal),
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Only the signed-out entry pages bounce a signed-in user to their own portal.
  // /auth/callback, /auth/confirm, /auth/update-password and
  // /auth/mfa-challenge must stay reachable with a session: password
  // recovery and the MFA step-up both run on an already signed-in user.
  const isSignedOutOnlyPage = [
    "/auth/login",
    "/auth/signup",
    "/auth/reset-password",
    "/auth/client/login",
    "/auth/client/reset-password",
  ].includes(
    request.nextUrl.pathname
  );

  if (!user && (isPortalRoute || isAdminRoute || isEmployeeRoute)) {
    const redirectUrl = new URL(portal === "customer" ? "/auth/client/login" : "/auth/login", request.url);
    redirectUrl.searchParams.set("redirectTo", request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (user && isSignedOutOnlyPage) {
    return NextResponse.redirect(new URL(portal === "customer" ? "/portal" : "/admin", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
