import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authCookieOptions, REMEMBER_COOKIE } from "@/lib/supabase/cookies";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/** Refreshes the Supabase session and sends signed-out visitors to /login. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const remember = request.cookies.get(REMEMBER_COOKIE)?.value === "1";

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet, headers) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) response.cookies.set(name, value, authCookieOptions(options, remember));
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });

  const { pathname, searchParams } = request.nextUrl;
  // Supabase falls back to the Site URL (e.g. "/?code=...") when the link's
  // redirect is not in its allow list; finish the sign-in there too.
  if (searchParams.has("code") && !pathname.startsWith("/auth/")) {
    const confirm = new URL("/auth/confirm", request.url);
    confirm.searchParams.set("code", searchParams.get("code")!);
    confirm.searchParams.set("next", "/");
    return NextResponse.redirect(confirm);
  }

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const isLogin = pathname === "/login";
  const isApi = pathname.startsWith("/api/");
  // Reachable without a session: requesting a reset link and landing from the email.
  const isPublic = pathname === "/forgot-password" || pathname.startsWith("/auth/");

  if (!signedIn && pathname === "/reset-password") {
    // The reset session comes from the email link; without it the page is useless.
    return NextResponse.redirect(new URL("/forgot-password?error=expired", request.url));
  }
  if (!signedIn && !isLogin && !isApi && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (signedIn && isLogin) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
