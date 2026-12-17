import { describe, expect, it } from "vitest";

import { calculateQuote, validateCommercialData } from "../../src/features/cotacoes/engine/index";
import type { QuoteResult } from "../../src/features/cotacoes/engine/types";

import { commercialDataFixture as data, officialCases } from "../fixtures/commercial-data.fixture";
import {
  createAdditionalConflictsFixture,
  syntheticAdditionalIds,
} from "../fixtures/additional-conflicts.fixture";
import { baseQuoteInput } from "../fixtures/quote-input.fixture";
import { vehicleCategoryFixture } from "../fixtures/vehicle-categories.fixture";


function officialProjection(result: QuoteResult) {
  if (result.status === "erro") return { status: result.status, codigo: result.codigo };
  if (result.status === "fora_da_tabela") {
    return {
      status: result.status,
      regional: result.regional,
      tabela: result.tabela,
      categoria: result.categoria,
      motivo: result.motivo,
      teto_centavos: result.teto_centavos,
      cobre_desde: result.cobre_desde,
    };
  }
  return {
    status: result.status,
    regional: result.regional,
    tabela: result.tabela,
    categoria: result.categoria,
    faixa: result.faixa,
    participacao: result.participacao,
    cobra_rastreador: result.cobra_rastreador,
    adesao_final_centavos: result.adesao_final_centavos,
    planos: result.planos.map((plan) => ({
      plano: plan.plano,
      selecionado: plan.selecionado,
      qtd_servicos: plan.servicos.length,
      adicionais_marcados: plan.adicionais.filter((additional) => additional.marcado).map((additional) => additional.id),
      mensalidade_original_centavos: plan.mensalidade_original_centavos,
      adicionais_centavos: plan.adicionais_centavos,
      mensalidade_final_centavos: plan.mensalidade_final_centavos,
      adesao_original_centavos: plan.adesao_original_centavos,
      adesao_final_centavos: plan.adesao_final_centavos,
    })),
    valida_ate: result.valida_ate,
  };
}

describe("casos oficiais do playbook", () => {
  for (const testCase of officialCases) {
    it(`${testCase.id}: ${testCase.titulo}`, () => {
      expect(officialProjection(calculateQuote(testCase.entrada, data))).toEqual(testCase.esperado);
    });
  }
});

describe("regras de borda do motor", () => {
  it("aceita veículo sem ano informado", () => {
    const result = calculateQuote({ ...baseQuoteInput, ano_modelo: null }, data);
    expect(result.status).toBe("ok");
  });

  it("retorna fora da tabela quando o ano é inferior ao mínimo", () => {
    const result = calculateQuote(
      {
        ...baseQuoteInput,
        marca: "Ford",
        modelo: "Ecosport",
        ano_modelo: 1992,
      },
      data,
    );

    expect(result).toMatchObject({
      status: "fora_da_tabela",
      motivo: "ano_nao_coberto",
      cobre_desde: 1993,
    });
  });

  it("aceita veículo exatamente no ano mínimo", () => {
    const result = calculateQuote({ ...baseQuoteInput, ano_modelo: 2015 }, data);
    expect(result.status).toBe("ok");
  });
  it("aceita a borda superior da faixa e rejeita um centavo acima do teto", () => {
    const atCeiling = calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: 15_000_000 }, data);
    const aboveCeiling = calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: 15_000_001 }, data);
    expect(atCeiling.status).toBe("ok");
    expect(aboveCeiling).toMatchObject({ status: "fora_da_tabela", motivo: "acima_do_teto", teto_centavos: 15_000_000 });
  });

  it.each(vehicleCategoryFixture.casos)(
    "$nome",
    ({ marca, modelo, categoria_esperada }) => {
    const custom = structuredClone(data);
    const selectedTable = custom.tabelas.find((table) => table.id === "sudeste-2026-09-30");
    if (!selectedTable) throw new Error("Tabela de fixture não encontrada.");
    const vehicleList = custom.listas_de_veiculos[selectedTable.lista_de_veiculos];
    for (const [category, entries] of Object.entries(vehicleCategoryFixture.lista)) {
      vehicleList[category] = entries.map((entry) => ({
        ...entry,
        familias: [...entry.familias],
        versoes: [...entry.versoes],
      }));
    }

    const result = calculateQuote(
      { ...baseQuoteInput, marca, modelo, valor_fipe_centavos: 5_000_000 },
      custom,
    );
    expect(result).toMatchObject({
      categoria: categoria_esperada,
      ...(categoria_esperada === "van"
        ? { status: "fora_da_tabela", motivo: "sem_faixa" }
        : { status: "ok" }),
    });
  });

  it("informa ano mínimo, plano indisponível e cupom inválido", () => {
    const oldVehicle = calculateQuote({ ...baseQuoteInput, marca: "Ford", modelo: "Ecosport", ano_modelo: 1900 }, data);
    const unavailablePlan = calculateQuote({ ...baseQuoteInput, plano: "motocicleta" }, data);
    const invalidCoupon = calculateQuote({ ...baseQuoteInput, cupom_pct: 12 }, data);
    expect(oldVehicle).toMatchObject({ status: "fora_da_tabela", motivo: "ano_nao_coberto" });
    expect(unavailablePlan).toMatchObject({ status: "erro", codigo: "plano_indisponivel" });
    expect(invalidCoupon).toMatchObject({ status: "erro", codigo: "entrada_invalida" });
  });

  it("ignora adicional não oferecido, preserva adesão original e detecta conflito", () => {
    const ignored = calculateQuote({ ...baseQuoteInput, adicionais: { essencial: ["inexistente"] }, adesoes: { essencial: 0 } }, data);
    expect(ignored).toMatchObject({ status: "ok" });
    if (ignored.status === "ok") {
      expect(ignored.planos[0]).toMatchObject({ adicionais_centavos: 0, adesao_original_centavos: 24_999, adesao_final_centavos: 0 });
    }
    const result = calculateQuote({
      ...baseQuoteInput,
      adicionais: { essencial: [syntheticAdditionalIds.free, syntheticAdditionalIds.conflict] },
    }, createAdditionalConflictsFixture());
    expect(result).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
  });

  it("calcula participação percentual quando a multiplicação intermediária excede Number.MAX_SAFE_INTEGER", () => {
    const synthetic = structuredClone(data);
    const table = synthetic.tabelas.find((item) => item.id === "sudeste-2026-09-30");
    const range = table?.faixas.find((item) => item.categoria === "carro");
    if (!table || !range) throw new Error("Fixture de faixa de carro não encontrada.");
    range.fipe_de_centavos = 0;
    range.fipe_ate_centavos = Number.MAX_SAFE_INTEGER;
    table.teto_centavos.carro = Number.MAX_SAFE_INTEGER;
    range.participacao = { tipo: "percentual", bps: 700 };
    table.faixas = [range];
    const result = calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: Number.MAX_SAFE_INTEGER }, synthetic);
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      expect(result.participacao.valor_centavos).toBe(Number((BigInt(Number.MAX_SAFE_INTEGER) * 700n * 2n + 10_000n) / 20_000n));
    }
  });

  it("rejeita ano inválido, mas aceita ano nulo", () => {
    const missing = {
      ...baseQuoteInput,
      ano_modelo: -1,
    };

    const nullable = {
      ...baseQuoteInput,
      ano_modelo: null,
    };

    expect(calculateQuote(missing, data)).toMatchObject({
      status: "erro",
      codigo: "entrada_invalida",
    });

    expect(calculateQuote(nullable, data).status).toBe("ok");
  });

  it("preserva a adesão original global e deriva a final do plano escolhido", () => {
    const noPlan = calculateQuote(baseQuoteInput, data);
    const selected = calculateQuote({ ...baseQuoteInput, plano: "essencial", adesoes: { essencial: 0 } }, data);
    expect(noPlan).toMatchObject({ status: "ok", adesao_original_centavos: 24_999, adesao_final_centavos: 24_999 });
    expect(selected).toMatchObject({ status: "ok", adesao_original_centavos: 24_999, adesao_final_centavos: 0 });
  });

  it("registra nome, preço e estado marcado de cada adicional no resultado", () => {
    const result = calculateQuote({ ...baseQuoteInput, adicionais: { essencial: ["vidros_75"] } }, data);
    expect(result.status).toBe("ok");
    if (result.status === "ok") {
      const additional = result.planos.find((plan) => plan.plano === "essencial")?.adicionais.find((item) => item.id === "vidros_75");
      expect(additional).toMatchObject({ id: "vidros_75", nome: expect.any(String), preco_centavos: expect.any(Number), marcado: true });
    }
  });

  it("não muta entrada nem dados comerciais", () => {
    const input = structuredClone(baseQuoteInput);
    const snapshot = structuredClone(data);
    calculateQuote(input, data);
    expect(input).toEqual(baseQuoteInput);
    expect(data).toEqual(snapshot);
  });
});

describe("fixtures sintéticas — R21: conflitos entre adicionais", () => {
  it("permite A gratuito e B separadamente", () => {
    const fixture = createAdditionalConflictsFixture();
    const onlyA = calculateQuote(
      { ...baseQuoteInput, adicionais: { essencial: [syntheticAdditionalIds.free] } },
      fixture,
    );
    const onlyB = calculateQuote(
      { ...baseQuoteInput, adicionais: { essencial: [syntheticAdditionalIds.conflict] } },
      fixture,
    );

    expect(onlyA).toMatchObject({ status: "ok" });
    expect(onlyB).toMatchObject({ status: "ok" });
    if (onlyA.status === "ok") expect(onlyA.planos[0].adicionais_centavos).toBe(0);
    if (onlyB.status === "ok") expect(onlyB.planos[0].adicionais_centavos).toBe(1234);
  });

  it("rejeita A e B juntos, inclusive na ordem invertida", () => {
    const regularOrder = calculateQuote(
      {
        ...baseQuoteInput,
        adicionais: { essencial: [syntheticAdditionalIds.free, syntheticAdditionalIds.conflict] },
      },
      createAdditionalConflictsFixture(),
    );
    const reverseOrder = calculateQuote(
      {
        ...baseQuoteInput,
        adicionais: { essencial: [syntheticAdditionalIds.conflict, syntheticAdditionalIds.free] },
      },
      createAdditionalConflictsFixture(),
    );

    expect(regularOrder).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
    expect(reverseOrder).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
  });

  it.each(["forward", "reverse"] as const)(
    "detecta conflito declarado somente na direção %s",
    (direction) => {
      const fixture = createAdditionalConflictsFixture();
      const free = fixture.adicionais.find((item) => item.id === syntheticAdditionalIds.free);
      const conflicting = fixture.adicionais.find((item) => item.id === syntheticAdditionalIds.conflict);
      if (!free || !conflicting) throw new Error("Adicionais sintéticos não encontrados.");
      free.conflita_com = direction === "forward" ? [conflicting.id] : [];
      conflicting.conflita_com = direction === "reverse" ? [free.id] : [];

      const result = calculateQuote(
        {
          ...baseQuoteInput,
          adicionais: { essencial: [free.id, conflicting.id] },
        },
        fixture,
      );
      expect(result).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
    },
  );

  it("rejeita conflito em combinação de três adicionais, preservando compatíveis isolados", () => {
    const fixture = createAdditionalConflictsFixture();
    const compatible = calculateQuote(
      {
        ...baseQuoteInput,
        adicionais: { essencial: [syntheticAdditionalIds.conflict, syntheticAdditionalIds.compatible] },
      },
      fixture,
    );
    const conflictAmongThree = calculateQuote(
      {
        ...baseQuoteInput,
        adicionais: {
          essencial: [
            syntheticAdditionalIds.free,
            syntheticAdditionalIds.conflict,
            syntheticAdditionalIds.compatible,
          ],
        },
      },
      fixture,
    );

    expect(compatible).toMatchObject({ status: "ok" });
    expect(conflictAmongThree).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
  });

  it("avalia conflito por plano, não entre planos distintos", () => {
    const result = calculateQuote(
      {
        ...baseQuoteInput,
        adicionais: {
          essencial: [syntheticAdditionalIds.free],
          principal: [syntheticAdditionalIds.conflict],
        },
      },
      createAdditionalConflictsFixture(),
    );

    expect(result).toMatchObject({ status: "ok" });
  });

  it("ignora adicional existente, mas não oferecido no plano, conforme R19", () => {
    const result = calculateQuote(
      {
        ...baseQuoteInput,
        adicionais: {
          essencial: [syntheticAdditionalIds.notOffered, syntheticAdditionalIds.free],
        },
      },
      createAdditionalConflictsFixture(),
    );

    expect(result).toMatchObject({ status: "ok" });
    if (result.status === "ok") {
      expect(result.planos[0]).toMatchObject({
        adicionais: expect.arrayContaining([
          expect.objectContaining({
            id: syntheticAdditionalIds.free,
            marcado: true,
            preco_centavos: 0,
          }),
        ]),
        adicionais_centavos: 0,
      });
    }
  });

  it("não cobra duas vezes um ID repetido na entrada", () => {
    const result = calculateQuote(
      {
        ...baseQuoteInput,
        adicionais: {
          essencial: [syntheticAdditionalIds.conflict, syntheticAdditionalIds.conflict],
        },
      },
      createAdditionalConflictsFixture(),
    );

    expect(result).toMatchObject({ status: "ok" });
    if (result.status === "ok") {
      expect(result.planos[0].adicionais_centavos).toBe(1234);
    }
  });
});


describe("validação da configuração comercial", () => {
  it("aceita o pacote oficial sem inconsistências estruturais", () => {
    expect(validateCommercialData(data)).toEqual([]);
  });

  it("identifica referências quebradas, valores negativos e faixas sobrepostas", () => {
    const invalid = structuredClone(data);
    invalid.bases[0].regionais.push("regional_inexistente");
    invalid.adicionais[0].preco_centavos = -1;
    const table = invalid.tabelas[0];
    const first = table.faixas[0];
    table.faixas.push({ ...structuredClone(first), fipe_de_centavos: first.fipe_de_centavos, fipe_ate_centavos: first.fipe_ate_centavos });
    const issues = validateCommercialData(invalid);
    expect(issues.some(issue => issue.message.includes("Regional inexistente"))).toBe(true);
    expect(issues.some(issue => issue.message.includes("Preço deve ser inteiro seguro"))).toBe(true);
    expect(issues.some(issue => issue.message.includes("Faixas sobrepostas"))).toBe(true);
  });
});
