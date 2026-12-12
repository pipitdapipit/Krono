import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";

/**
 * Landing point for links in Supabase emails (password reset, sign-up
 * confirmation). Turns the link into a session, then continues to `next`.
 * Handles both the default PKCE link (?code=) and token-hash links
 * (?token_hash=&type=) from a customised email template.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = url.searchParams.get("next") ?? "/";
  // Only same-site relative paths, so the link cannot redirect elsewhere.
  const target = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  const supabase = await createSupabaseServer();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }

  if (!ok) {
    return NextResponse.redirect(new URL("/forgot-password?error=link", request.url));
  }
  return NextResponse.redirect(new URL(target, request.url));
}
