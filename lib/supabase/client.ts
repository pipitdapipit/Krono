"use client";

import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { authCookieOptions, REMEMBER_COOKIE, REMEMBER_MAX_AGE } from "./cookies";
import { supabaseKey, supabaseUrl } from "./env";

let client: SupabaseClient | undefined;

const readCookies = () => parseCookieHeader(document.cookie).map(({ name, value }) => ({ name, value: value ?? "" }));

function remembered(): boolean {
  return readCookies().some((c) => c.name === REMEMBER_COOKIE && c.value === "1");
}

/** Call before signing in: decides whether the login outlives the browser session. */
export function setRememberMe(on: boolean) {
  document.cookie = serializeCookieHeader(REMEMBER_COOKIE, on ? "1" : "", {
    path: "/",
    sameSite: "lax",
    secure: window.location.protocol === "https:",
    maxAge: on ? REMEMBER_MAX_AGE : 0,
  });
}

export function getSupabase(): SupabaseClient {
  client ??= createBrowserClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: readCookies,
      setAll: (toSet) => {
        const remember = remembered();
        for (const { name, value, options } of toSet) {
          document.cookie = serializeCookieHeader(name, value, authCookieOptions(options, remember) ?? {});
        }
      },
    },
  });
  return client;
}
