import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

type Flow = "signup" | "recovery";

/**
 * Landing point for links in Supabase emails. Turns the link into a session
 * and continues to `next`:
 * - sign-up verification (flow=signup) goes to the dashboard;
 * - password reset (flow=recovery) goes to /reset-password.
 * Handles the default PKCE link (?code=) and token-hash links
 * (?token_hash=&type=) from a customised email template.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = url.searchParams.get("next") ?? "/";
  // Only same-site relative paths, so the link cannot redirect elsewhere.
  const target = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const flow: Flow =
    url.searchParams.get("flow") === "recovery" || type === "recovery" || target === "/reset-password"
      ? "recovery"
      : "signup";

  const supabase = await createSupabaseServer();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }

  if (ok) return NextResponse.redirect(new URL(flow === "signup" ? "/" : target, request.url));

  if (flow === "recovery") {
    return NextResponse.redirect(new URL("/forgot-password?error=link", request.url));
  }
  // A ?code= means Supabase already verified the email before redirecting
  // here; only the session failed (e.g. the link was opened in another
  // browser). The account works, so just ask the user to sign in.
  return NextResponse.redirect(new URL(`/login?verify=${code ? "done" : "link"}`, request.url));
}
