"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database.types";
import { getPublicSupabaseConfig } from "./env";

export function createSupabaseBrowserClient() {
  const config = getPublicSupabaseConfig();
  if (!config.configured) {
    throw new Error("Supabase público não configurado.");
  }

  return createBrowserClient<Database>(config.url, config.publishableKey);
}
