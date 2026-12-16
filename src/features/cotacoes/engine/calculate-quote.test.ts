import commercialData from "../../../../docs/requisitos/dados.json";
import { describe, expect, it } from "vitest";

import { calculateQuote, roundHalfUp } from "./index";
import type { CommercialData, QuoteInput, QuoteResult } from "./types";

const data = commercialData as unknown as CommercialData;
const officialCases = commercialData.casos_de_conferencia.casos;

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
      adicionais_marcados: plan.adicionais_marcados,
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
      expect(officialProjection(calculateQuote(testCase.entrada as QuoteInput, data))).toEqual(testCase.esperado);
    });
  }
});

describe("arredondamento monetário", () => {
  it("mantém resultado exato, sem fração", () => expect(roundHalfUp(1_000, 100)).toBe(10));
  it("arredonda fração menor que meio centavo para baixo", () => expect(roundHalfUp(1_049, 100)).toBe(10));
  it("arredonda exatamente meio centavo para cima", () => expect(roundHalfUp(1_050, 100)).toBe(11));
  it("arredonda fração maior que meio centavo para cima", () => expect(roundHalfUp(1_051, 100)).toBe(11));
  it("arredonda participação percentual sem ponto flutuante", () => expect(roundHalfUp(2_580_150 * 700, 10_000)).toBe(180_611));
  it("arredonda cupom conforme o exemplo oficial", () => expect(roundHalfUp(26_467 * 90, 100)).toBe(23_820));
});

describe("regras de borda do motor", () => {
  const baseInput: QuoteInput = {
    data: "2026-12-14", base: "ligados-internos", uf: "SP", tipo: "carro", marca: "Hyundai",
    modelo: "Creta Attitude 1.6 16V Flex Aut.", ano_modelo: 2018, valor_fipe_centavos: 7_782_900,
  };

  it("aceita a borda superior da faixa e rejeita um centavo acima do teto", () => {
    const atCeiling = calculateQuote({ ...baseInput, valor_fipe_centavos: 15_000_000 }, data);
    const aboveCeiling = calculateQuote({ ...baseInput, valor_fipe_centavos: 15_000_001 }, data);
    expect(atCeiling.status).toBe("ok");
    expect(aboveCeiling).toMatchObject({ status: "fora_da_tabela", motivo: "acima_do_teto", teto_centavos: 15_000_000 });
  });

  it("prioriza versão exata, depois a família mais longa e o desempate de categoria", () => {
    const custom = structuredClone(data);
    custom.listas_de_veiculos["sudeste-2026-09-30"].carro = [{ marca: "Marca", ano_minimo: null, versoes: ["MODELO X"], familias: ["MODELO"] }];
    custom.listas_de_veiculos["sudeste-2026-09-30"].importado = [{ marca: "Marca", ano_minimo: null, versoes: [], familias: ["MODELO X"] }];
    const result = calculateQuote({ ...baseInput, marca: "Marca", modelo: "Modelo X", valor_fipe_centavos: 5_000_000 }, custom);
    expect(result).toMatchObject({ status: "ok", categoria: "carro" });
  });

  it("informa ano mínimo, plano indisponível e cupom inválido", () => {
    const oldVehicle = calculateQuote({ ...baseInput, marca: "Ford", modelo: "Ecosport", ano_modelo: 1900 }, data);
    const unavailablePlan = calculateQuote({ ...baseInput, plano: "motocicleta" }, data);
    const invalidCoupon = calculateQuote({ ...baseInput, cupom_pct: 12 }, data);
    expect(oldVehicle).toMatchObject({ status: "fora_da_tabela", motivo: "ano_nao_coberto" });
    expect(unavailablePlan).toMatchObject({ status: "erro", codigo: "plano_indisponivel" });
    expect(invalidCoupon).toMatchObject({ status: "erro", codigo: "entrada_invalida" });
  });

  it("ignora adicional não oferecido, preserva adesão original e detecta conflito", () => {
    const ignored = calculateQuote({ ...baseInput, adicionais: { essencial: ["inexistente"] }, adesoes: { essencial: 0 } }, data);
    expect(ignored).toMatchObject({ status: "ok" });
    if (ignored.status === "ok") {
      expect(ignored.planos[0]).toMatchObject({ adicionais_centavos: 0, adesao_original_centavos: 24_999, adesao_final_centavos: 0 });
    }
    const conflicting = structuredClone(data);
    conflicting.adicionais[0].conflita_com = ["vidros_75"];
    const result = calculateQuote({ ...baseInput, adicionais: { essencial: ["carro_reserva_mais_15_dias", "vidros_75"] } }, conflicting);
    expect(result).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
  });

  it("não muta entrada nem dados comerciais", () => {
    const input = structuredClone(baseInput);
    const snapshot = structuredClone(data);
    calculateQuote(input, data);
    expect(input).toEqual(baseInput);
    expect(data).toEqual(snapshot);
  });
});

describe("fixtures sintéticas — R21: conflitos entre adicionais", () => {
  const input: QuoteInput = {
    data: "2026-12-14",
    base: "ligados-internos",
    uf: "SP",
    tipo: "carro",
    marca: "Hyundai",
    modelo: "Creta Attitude 1.6 16V Flex Aut.",
    ano_modelo: 2018,
    valor_fipe_centavos: 7_782_900,
  };

  function conflictFixture(): CommercialData {
    const fixture = structuredClone(data);
    fixture.adicionais.push(
      {
        id: "sintetico_a_gratuito",
        nome: "Sintético A gratuito",
        preco_centavos: 0,
        conflita_com: ["sintetico_b"],
      },
      {
        id: "sintetico_b",
        nome: "Sintético B",
        preco_centavos: 1234,
        conflita_com: ["sintetico_a_gratuito"],
      },
      {
        id: "sintetico_c_compativel",
        nome: "Sintético C compatível",
        preco_centavos: 456,
        conflita_com: [],
      },
      {
        id: "sintetico_nao_oferecido",
        nome: "Sintético não oferecido",
        preco_centavos: 999,
        conflita_com: ["sintetico_a_gratuito"],
      },
    );
    const essential = fixture.planos.find((plan) => plan.id === "essencial");
    const principal = fixture.planos.find((plan) => plan.id === "principal");
    if (!essential || !principal) throw new Error("Fixture inválida: planos esperados não encontrados.");

    essential.composicao.sudeste.adicionais.push(
      { adicional: "sintetico_a_gratuito", preco_centavos: 0 },
      { adicional: "sintetico_b", preco_centavos: 1234 },
      { adicional: "sintetico_c_compativel", preco_centavos: 456 },
    );
    principal.composicao.sudeste.adicionais.push({ adicional: "sintetico_b", preco_centavos: 1234 });
    return fixture;
  }

  it("permite A gratuito e B separadamente", () => {
    const fixture = conflictFixture();
    const onlyA = calculateQuote({ ...input, adicionais: { essencial: ["sintetico_a_gratuito"] } }, fixture);
    const onlyB = calculateQuote({ ...input, adicionais: { essencial: ["sintetico_b"] } }, fixture);

    expect(onlyA).toMatchObject({ status: "ok" });
    expect(onlyB).toMatchObject({ status: "ok" });
    if (onlyA.status === "ok") expect(onlyA.planos[0].adicionais_centavos).toBe(0);
    if (onlyB.status === "ok") expect(onlyB.planos[0].adicionais_centavos).toBe(1234);
  });

  it("rejeita A e B juntos, inclusive na ordem invertida", () => {
    const fixture = conflictFixture();
    const regularOrder = calculateQuote(
      { ...input, adicionais: { essencial: ["sintetico_a_gratuito", "sintetico_b"] } },
      fixture,
    );
    const reverseOrder = calculateQuote(
      { ...input, adicionais: { essencial: ["sintetico_b", "sintetico_a_gratuito"] } },
      fixture,
    );

    expect(regularOrder).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
    expect(reverseOrder).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
  });

  it("rejeita conflito em combinação de três adicionais, preservando compatíveis isolados", () => {
    const fixture = conflictFixture();
    const compatible = calculateQuote(
      { ...input, adicionais: { essencial: ["sintetico_b", "sintetico_c_compativel"] } },
      fixture,
    );
    const conflictAmongThree = calculateQuote(
      { ...input, adicionais: { essencial: ["sintetico_a_gratuito", "sintetico_b", "sintetico_c_compativel"] } },
      fixture,
    );

    expect(compatible).toMatchObject({ status: "ok" });
    expect(conflictAmongThree).toMatchObject({ status: "erro", codigo: "adicionais_conflitantes" });
  });

  it("avalia conflito por plano, não entre planos distintos", () => {
    const result = calculateQuote(
      {
        ...input,
        adicionais: {
          essencial: ["sintetico_a_gratuito"],
          principal: ["sintetico_b"],
        },
      },
      conflictFixture(),
    );

    expect(result).toMatchObject({ status: "ok" });
  });

  it("ignora adicional existente, mas não oferecido no plano, conforme R19", () => {
    const result = calculateQuote(
      { ...input, adicionais: { essencial: ["sintetico_nao_oferecido", "sintetico_a_gratuito"] } },
      conflictFixture(),
    );

    expect(result).toMatchObject({ status: "ok" });
    if (result.status === "ok") {
      expect(result.planos[0]).toMatchObject({
        adicionais_marcados: ["sintetico_a_gratuito"],
        adicionais_centavos: 0,
      });
    }
  });
});
