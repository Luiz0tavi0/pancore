//src/lib/supabase/server.ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database.types";
import { getPublicSupabaseConfig } from "./env";

export async function createSupabaseServerClient(
  options: { writeCookies?: boolean } = {},
) {
  const config = getPublicSupabaseConfig();
  if (!config.configured) {
    throw new Error("Supabase público não configurado.");
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        if (!options.writeCookies) return;
        cookiesToSet.forEach(({ name, value, options: cookieOptions }) => {
          cookieStore.set(name, value, cookieOptions);
        });
      },
    },
  });
}
