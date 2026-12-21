import { createClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Database } from "@/types/database.types";
import { getQuotesOverview } from "@/server/repositories/operations";

const { createSupabaseServerClient } = vi.hoisted(() => ({
  createSupabaseServerClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient }));

const supabaseUrl = "https://example.supabase.co";
const supabaseKey = "sb_publishable_test";
const negotiationId = "9a8cc588-a4b2-4601-b501-62e86a1aa7fe";

function mockDatabase(handler: (url: URL) => Response) {
  const fetchMock = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(input instanceof Request ? input.url : input.toString());
    return handler(url);
  });
  createSupabaseServerClient.mockResolvedValue(createClient<Database>(supabaseUrl, supabaseKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: fetchMock },
  }));
  return fetchMock;
}

describe("histórico de cotações", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", supabaseUrl);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", supabaseKey);
    createSupabaseServerClient.mockReset();
  });

  afterEach(() => vi.unstubAllEnvs());

  it("filtra no Supabase pela negociação e inclui cotações sem proposta", async () => {
    const baseQuote = {
      negociacao_id: negotiationId,
      data_cotacao: "2026-12-20",
      valor_fipe_centavos: 4_465_600,
    };
    mockDatabase((url) => {
      switch (url.pathname) {
        case "/rest/v1/cotacoes":
          expect(url.searchParams.get("negociacao_id")).toBe(`eq.${negotiationId}`);
          expect(url.searchParams.get("order")).toBe("created_at.desc");
          expect(url.searchParams.has("limit")).toBe(false);
          return Response.json([
            { ...baseQuote, id: "quote-2", numero: 2, resultado_status: "fora_da_tabela", idempotency_key: "no-proposal" },
            { ...baseQuote, id: "quote-1", numero: 1, resultado_status: "ok", idempotency_key: "public-link" },
          ]);
        case "/rest/v1/negociacoes":
          expect(url.searchParams.get("id")).toBe(`in.(${negotiationId})`);
          return Response.json([{ id: negotiationId, cliente_id: "client-1", veiculo_id: "vehicle-1" }]);
        case "/rest/v1/clientes":
          return Response.json([{ id: "client-1", nome: "Cliente" }]);
        case "/rest/v1/veiculos":
          return Response.json([{ id: "vehicle-1", tipo: "carro", marca: "Marca", modelo: "Modelo", ano_modelo: 2020, placa: null }]);
        case "/rest/v1/propostas":
          expect(url.searchParams.get("cotacao_id")).toBe("in.(quote-2,quote-1)");
          return Response.json([{ cotacao_id: "quote-1", valida_ate: "2026-12-28", revoked_at: null }]);
        default:
          throw new Error(`Consulta inesperada: ${url.pathname}`);
      }
    });

    await expect(getQuotesOverview(negotiationId)).resolves.toMatchObject({
      status: "ok",
      data: [
        { id: "quote-2", number: 2, result: "fora_da_tabela", idempotencyKey: null, status: "sem_proposta" },
        { id: "quote-1", number: 1, result: "ok", idempotencyKey: "public-link", validaAte: "2026-12-28" },
      ],
    });
  });

  it("não consulta relacionamentos quando a negociação não tem cotações visíveis", async () => {
    const fetchMock = mockDatabase(() => Response.json([]));

    await expect(getQuotesOverview(negotiationId)).resolves.toEqual({ status: "ok", data: [] });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("diferencia falha da consulta e histórico vazio", async () => {
    mockDatabase(() => Response.json({ message: "Erro de consulta" }, { status: 400 }));

    await expect(getQuotesOverview(negotiationId)).resolves.toMatchObject({ status: "error" });
  });

  it("mantém o limite de 50 registros no histórico geral", async () => {
    mockDatabase((url) => {
      expect(url.searchParams.has("negociacao_id")).toBe(false);
      expect(url.searchParams.get("limit")).toBe("50");
      return Response.json([]);
    });

    await expect(getQuotesOverview()).resolves.toEqual({ status: "ok", data: [] });
  });
});
