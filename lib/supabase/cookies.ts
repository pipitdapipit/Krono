import type { CookieOptions } from "@supabase/ssr";

/**
 * Turns Supabase's auth cookies (always written with a 400-day max age) into
 * session cookies, which the browser drops when it is closed, so the user has
 * to sign in again. Deletions (maxAge 0) pass through unchanged.
 */
export function sessionOnly(options: CookieOptions | undefined): CookieOptions | undefined {
  if (!options || options.maxAge === 0) return options;
  const rest = { ...options };
  delete rest.maxAge;
  delete rest.expires;
  return rest;
}
