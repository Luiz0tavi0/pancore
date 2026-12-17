import { z } from "zod";

const publicSupabaseEnvironmentSchema = z.object({
  url: z.string().url(),
  publishableKey: z.string().trim().min(1),
});

export type PublicSupabaseConfig =
  | { configured: true; url: string; publishableKey: string }
  | { configured: false };

export function getPublicSupabaseConfig(): PublicSupabaseConfig {
  const parsed = publicSupabaseEnvironmentSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  if (!parsed.success) return { configured: false };

  return {
    configured: true,
    url: parsed.data.url,
    publishableKey: parsed.data.publishableKey,
  };
}
