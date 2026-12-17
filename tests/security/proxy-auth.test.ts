import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const authMock = vi.hoisted(() => ({
  getUser: vi.fn(),
}));
const createServerClientMock = vi.hoisted(() => vi.fn());

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));

import { proxy } from "@/proxy";

const configuredEnvironment = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
};

function request(path: string, cookies: Record<string, string> = {}) {
  return new NextRequest(new URL(path, "https://pancore.test"), {
    headers: {
      cookie: Object.entries(cookies)
        .map(([name, value]) => `${name}=${value}`)
        .join("; "),
    },
  });
}

describe("autenticação no proxy", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", configuredEnvironment.NEXT_PUBLIC_SUPABASE_URL);
    vi.stubEnv(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      configuredEnvironment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    );
    createServerClientMock.mockReset();
    authMock.getUser.mockReset();
    createServerClientMock.mockImplementation((_url, _key, options) => ({
      auth: authMock,
      options,
    }));
  });

  it("redireciona /inicio sem sessão para /login", async () => {
    authMock.getUser.mockResolvedValue({ data: { user: null }, error: null });

    const response = await proxy(request("/inicio"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://pancore.test/login?next=%2Finicio");
  });

  it("libera /inicio com uma sessão válida", async () => {
    authMock.getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });

    const response = await proxy(request("/inicio"));

    expect(response.status).toBe(200);
    expect(authMock.getUser).toHaveBeenCalledOnce();
  });

  it("redireciona /login para /inicio com uma sessão válida", async () => {
    authMock.getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });

    const response = await proxy(request("/login"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://pancore.test/inicio");
  });

  it("preserva o cookie renovado ao redirecionar uma sessão expirada", async () => {
    let cookiesAvailableToTheFollowingRender: { name: string; value: string }[] = [];
    authMock.getUser.mockImplementation(async () => {
      const clientOptions = createServerClientMock.mock.calls[0]?.[2];
      clientOptions.cookies.setAll([
        {
          name: "sb-example-auth-token",
          value: "renewed-token",
          options: { path: "/", httpOnly: true },
        },
      ]);
      cookiesAvailableToTheFollowingRender = clientOptions.cookies.getAll();
      return { data: { user: null }, error: { message: "JWT expired" } };
    });

    const response = await proxy(request("/inicio", { "sb-example-auth-token": "expired-token" }));

    expect(response.headers.get("location")).toContain("/login?next=%2Finicio&reason=session");
    expect(response.cookies.get("sb-example-auth-token")?.value).toBe("renewed-token");
    expect(cookiesAvailableToTheFollowingRender).toContainEqual({
      name: "sb-example-auth-token",
      value: "renewed-token",
    });
  });

  it("redireciona erro de configuração sem criar loop no proxy", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    const privateResponse = await proxy(request("/inicio"));
    const loginResponse = await proxy(request("/login"));

    expect(privateResponse.headers.get("location")).toBe("https://pancore.test/login?error=configuration");
    expect(loginResponse.status).toBe(200);
    expect(createServerClientMock).not.toHaveBeenCalled();
  });
});
