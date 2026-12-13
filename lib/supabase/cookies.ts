import type { CookieOptions } from "@supabase/ssr";

/** Set when the user ticks "Ingat saya"; then the login survives closing the browser. */
export const REMEMBER_COOKIE = "krono-remember";
/** Browsers cap cookie lifetimes at 400 days. */
export const REMEMBER_MAX_AGE = 400 * 24 * 60 * 60;

/**
 * Supabase writes auth cookies with a 400-day max age. Unless the user asked
 * to be remembered, strip it so they become session cookies, which the
 * browser drops when it is closed. Deletions (maxAge 0) pass through unchanged.
 */
export function authCookieOptions(options: CookieOptions | undefined, remember: boolean): CookieOptions | undefined {
  if (remember || !options || options.maxAge === 0) return options;
  const rest = { ...options };
  delete rest.maxAge;
  delete rest.expires;
  return rest;
}
