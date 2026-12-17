import { describe, expect, it } from "vitest";
import commercialData from "../../docs/requisitos/dados.json";
import { calculateQuote } from "../../src/features/cotacoes/engine";
import type { CommercialData } from "../../src/features/cotacoes/engine/types";
import {
  buildQuoteInput,
  parseQuoteSimulationFormData,
  type QuoteNegotiationContext,
} from "../../src/server/actions/quote-simulation";

const data = commercialData as unknown as CommercialData;

const context: QuoteNegotiationContext = {
  negotiationId: "10000000-0000-4000-8000-000000000100",
  createdAt: "2026-12-14T10:00:00.000Z",
  stage: "novo_lead",
  baseId: "ligados-internos",
  baseName: "Ligados Internos",
  uf: "SP",
  client: {
    name: "Cliente Teste",
    phone: "11999999999",
    email: "cliente@example.com",
  },
  vehicle: {
    type: "carro",
    brand: "Hyundai",
    model: "Creta Attitude 1.6 16V Flex Aut.",
    modelYear: 2018,
    plate: "ABC1D23",
  },
  fipe: {
    valueInCents: 7_782_900,
    code: "015156-0",
    referenceCode: "340",
    referenceMonth: "dezembro de 2026",
    provider: "parallelum",
    origin: "api",
  },
};

describe("quote simulation helpers", () => {
  it("monta QuoteInput com dados comerciais vindos da negociação", () => {
    const input = buildQuoteInput(
      context,
      {
        planId: "principal",
        couponPct: 10,
        additionalIdsByPlan: { principal: ["vidros_75"] },
        adhesionsInCentsByPlan: { principal: 20_000 },
      },
      "2026-12-14",
    );

    expect(input).toEqual({
      data: "2026-12-14",
      base: "ligados-internos",
      uf: "SP",
      tipo: "carro",
      marca: "Hyundai",
      modelo: "Creta Attitude 1.6 16V Flex Aut.",
      ano_modelo: 2018,
      valor_fipe_centavos: 7_782_900,
      plano: "principal",
      cupom_pct: 10,
      adicionais: { principal: ["vidros_75"] },
      adesoes: { principal: 20_000 },
    });
  });

  it("parseia seleção de plano, adicionais, cupom e adesão combinada", () => {
    const formData = new FormData();
    formData.set("planId", "principal");
    formData.set("couponPct", "15");
    formData.append("additional:principal", "vidros_75");
    formData.append("additional:principal", "terceiros_mais_20_mil");
    formData.set("adhesion:principal", "R$ 123,45");

    const parsed = parseQuoteSimulationFormData(formData);

    expect(parsed).toEqual({
      error: null,
      selection: {
        planId: "principal",
        couponPct: 15,
        additionalIdsByPlan: {
          principal: ["vidros_75", "terceiros_mais_20_mil"],
        },
        adhesionsInCentsByPlan: { principal: 12_345 },
      },
    });
  });

  it("rejeita cupom fora dos percentuais permitidos", () => {
    const formData = new FormData();
    formData.set("couponPct", "12");

    const parsed = parseQuoteSimulationFormData(formData);

    expect(parsed.error).toBe("O cupom informado é inválido.");
  });

  it("integra o input montado com o motor e seleciona o plano informado", () => {
    const input = buildQuoteInput(
      context,
      {
        planId: "principal",
        couponPct: 10,
        additionalIdsByPlan: { principal: ["vidros_75"] },
        adhesionsInCentsByPlan: { principal: 20_000 },
      },
      "2026-12-14",
    );

    const result = calculateQuote(input, data);

    expect(result).toMatchObject({
      status: "ok",
      plano_escolhido: "principal",
      cupom_pct: 10,
      adesao_final_centavos: 20_000,
    });
    if (result.status === "ok") {
      expect(result.planos.find((plan) => plan.plano === "principal")).toMatchObject({
        selecionado: true,
        adicionais: expect.arrayContaining([
          expect.objectContaining({ id: "vidros_75", marcado: true }),
        ]),
      });
    }
  });

  it("mantém adicional inválido fora do cálculo comercial", () => {
    const input = buildQuoteInput(
      context,
      {
        planId: "principal",
        couponPct: null,
        additionalIdsByPlan: { principal: ["adicional_inexistente"] },
        adhesionsInCentsByPlan: {},
      },
      "2026-12-14",
    );

    const result = calculateQuote(input, data);

    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      const plan = result.planos.find((candidate) => candidate.plano === "principal");
      expect(plan?.adicionais_centavos).toBe(0);
    }
  });
});
