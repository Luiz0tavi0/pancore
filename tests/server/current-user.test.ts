import { beforeEach, describe, expect, it, vi } from "vitest";

const createSupabaseServerClientMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: createSupabaseServerClientMock,
}));

import { loadCurrentProfile } from "@/server/services/current-user";

describe("perfil da sessão atual", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
    createSupabaseServerClientMock.mockReset();
  });

  it("trata um usuário autenticado sem perfil sem classificá-lo como não autenticado", async () => {
    createSupabaseServerClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "user-without-profile", email: "vendedor@vertice.test" } },
          error: null,
        }),
      },
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          }),
        }),
      }),
    });

    await expect(loadCurrentProfile()).resolves.toEqual({
      status: "missing_profile",
      email: "vendedor@vertice.test",
    });
  });

  it("reporta configuração ausente sem inicializar um cliente Supabase", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    await expect(loadCurrentProfile()).resolves.toEqual({ status: "not_configured" });
    expect(createSupabaseServerClientMock).not.toHaveBeenCalled();
  });
});
