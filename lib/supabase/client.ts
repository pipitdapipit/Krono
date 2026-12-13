"use client";

import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sessionOnly } from "./cookies";
import { supabaseKey, supabaseUrl } from "./env";

let client: SupabaseClient | undefined;

export function getSupabase(): SupabaseClient {
  client ??= createBrowserClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => parseCookieHeader(document.cookie).map(({ name, value }) => ({ name, value: value ?? "" })),
      setAll: (toSet) => {
        for (const { name, value, options } of toSet) {
          document.cookie = serializeCookieHeader(name, value, sessionOnly(options) ?? {});
        }
      },
    },
  });
  return client;
}
