import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Runs before protected routes:
 *  1. Refreshes the Supabase session cookie (supabase mode).
 *  2. Redirects unauthenticated visitors to /login.
 * Role checks happen in the server layouts (requireArea) and in RLS.
 */
const PROTECTED = ["/workspace", "/admin", "/files"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const toLogin = () => {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  };

  // Must match src/lib/env.ts: production defaults to Supabase, elsewhere to demo.
  const dataSource =
    (process.env.LEAN_DATA_SOURCE?.trim().toLowerCase() || undefined) ??
    (process.env.VERCEL_ENV === "production" ? "supabase" : "demo");
  if (dataSource === "demo") {
    if (isProtected && !request.cookies.get("lean_demo_user")) return toLogin();
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );
  // getClaims refreshes an expired session (writing the new cookies) and verifies
  // the token signature locally with the project's cached public keys.
  const { data } = await supabase.auth.getClaims();
  if (isProtected && !data?.claims.sub) return toLogin();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|ico)$).*)"],
};
