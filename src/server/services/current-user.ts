//src/server/services/current-user.ts
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";
import type { Profile } from "@/types/database.types";

export type CurrentProfileResult =
  | { status: "unauthenticated" }
  | { status: "not_configured" }
  | { status: "missing_profile"; email: string | null }
  | { status: "error" }
  | {
      status: "ready";
      userId: string;
      email: string | null;
      profile: Profile;
      baseName: string | null;
    };

export async function loadCurrentProfile(): Promise<CurrentProfileResult> {
  if (!getPublicSupabaseConfig().configured) return { status: "not_configured" };
  const supabase = await createSupabaseServerClient();

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return { status: "unauthenticated" };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, nome, whatsapp, role, base_id, created_at, updated_at")
    .eq("id", userData.user.id)
    .maybeSingle();

  if (profileError) return { status: "error" };
  if (!profile) {
    return { status: "missing_profile", email: userData.user.email ?? null };
  }

  let baseName: string | null = null;
  if (profile.base_id) {
    const { data: base, error: baseError } = await supabase
      .from("bases")
      .select("id, nome")
      .eq("id", profile.base_id)
      .maybeSingle();
    if (baseError || !base) return { status: "error" };
    baseName = base.nome;
  }

  return {
    status: "ready",
    userId: userData.user.id,
    email: userData.user.email ?? null,
    profile,
    baseName,
  };
}
