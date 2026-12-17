import { describe, expect, it } from "vitest";

import { calculateQuote } from "../../src/features/cotacoes/engine";
import { commercialDataFixture } from "../fixtures/commercial-data.fixture";
import { baseQuoteInput } from "../fixtures/quote-input.fixture";

const invalidInputs: Array<[string, unknown]> = [
  ["null", null],
  ["primitive", "not an input"],
  ["array", []],
  ["date is not a string", { ...baseQuoteInput, data: 20261214 }],
  ["date has the wrong format", { ...baseQuoteInput, data: "2026-2-14" }],
  ["date does not exist", { ...baseQuoteInput, data: "2026-02-29" }],
  ["base is not a string", { ...baseQuoteInput, base: 42 }],
  ["base is blank", { ...baseQuoteInput, base: "  " }],
  ["vehicle type is not a string", { ...baseQuoteInput, tipo: 42 }],
  ["vehicle type is unsupported", { ...baseQuoteInput, tipo: "aviao" }],
  ["brand is not a string", { ...baseQuoteInput, marca: 42 }],
  ["brand is blank", { ...baseQuoteInput, marca: " " }],
  ["model is not a string", { ...baseQuoteInput, modelo: 42 }],
  ["model is blank", { ...baseQuoteInput, modelo: " " }],
  ["UF is not a string or null", { ...baseQuoteInput, uf: 42 }],
  ["FIPE is not an integer", { ...baseQuoteInput, valor_fipe_centavos: 10.5 }],
  ["FIPE is negative", { ...baseQuoteInput, valor_fipe_centavos: -1 }],
  ["year is not an integer", { ...baseQuoteInput, ano_modelo: 2020.5 }],
  ["year is negative", { ...baseQuoteInput, ano_modelo: -1 }],
  ["plan is not a string", { ...baseQuoteInput, plano: 42 }],
  ["plan is blank", { ...baseQuoteInput, plano: "  " }],
  ["additional selection is not a record", { ...baseQuoteInput, adicionais: [] }],
  ["additional selection is null", { ...baseQuoteInput, adicionais: null }],
  ["additional selection has a blank plan key", { ...baseQuoteInput, adicionais: { " ": [] } }],
  ["additional selection is not an array", { ...baseQuoteInput, adicionais: { essencial: "vidros_75" } }],
  ["additional selection contains a non-string ID", { ...baseQuoteInput, adicionais: { essencial: [7] } }],
  ["adhesion selection is not a record", { ...baseQuoteInput, adesoes: [] }],
  ["adhesion selection is null", { ...baseQuoteInput, adesoes: null }],
  ["adhesion selection has a blank plan key", { ...baseQuoteInput, adesoes: { " ": 100 } }],
  ["adhesion is not an integer", { ...baseQuoteInput, adesoes: { essencial: 1.5 } }],
  ["adhesion is negative", { ...baseQuoteInput, adesoes: { essencial: -1 } }],
  ["coupon is not a number", { ...baseQuoteInput, cupom_pct: "10" }],
  ["coupon is unsupported", { ...baseQuoteInput, cupom_pct: 12 }],
];

describe("validação de entrada em runtime", () => {
  it.each(invalidInputs)("rejeita entrada inválida: %s", (_description, input) => {
    expect(calculateQuote(input, commercialDataFixture)).toMatchObject({
      status: "erro",
      codigo: "entrada_invalida",
    });
  });

  it.each(["carro", "moto", "caminhao"] as const)("aceita o tipo comercial %s", (tipo) => {
    const result = calculateQuote({ ...baseQuoteInput, tipo }, commercialDataFixture);

    expect(result.status).not.toBe("erro");
  });

  it("aceita campos opcionais ausentes ou nulos e seleções vazias", () => {
    const data = structuredClone(commercialDataFixture);
    const base = data.bases.find((candidate) => candidate.id === "ligados-internos");
    if (!base) throw new Error("Base de fixture ausente.");
    base.regionais = ["sudeste"];
    const result = calculateQuote(
      {
        ...baseQuoteInput,
        uf: null,
        plano: null,
        adicionais: {},
        adesoes: {},
        cupom_pct: null,
      },
      data,
    );

    expect(result.status).toBe("ok");
  });
});
