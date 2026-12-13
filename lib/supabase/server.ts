import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { sessionOnly } from "./cookies";
import { supabaseKey, supabaseUrl } from "./env";

/** Supabase client acting as the signed-in user, so RLS applies. */
export async function createSupabaseServer() {
  const cookieStore = await cookies();
  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, sessionOnly(options));
        } catch {
          // Called from a context that cannot set cookies; the proxy refreshes them.
        }
      },
    },
  });
}
