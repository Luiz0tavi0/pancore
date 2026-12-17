import { afterEach, describe, expect, it, vi } from "vitest";

import { getPublicSupabaseConfig } from "../../src/lib/supabase/env";

const supabaseUrl = "https://example.supabase.co";

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("configuração pública do Supabase", () => {
    it("usa a chave publishable configurada", () => {
        vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", supabaseUrl);
        vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");

        expect(getPublicSupabaseConfig()).toEqual({
            configured: true,
            url: supabaseUrl,
            publishableKey: "sb_publishable_test",
        });
    });

    it("exige a chave publishable", () => {
        vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", supabaseUrl);
        vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

        expect(getPublicSupabaseConfig()).toEqual({
            configured: false,
        });
    });
});
