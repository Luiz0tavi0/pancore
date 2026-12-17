import { describe, expect, it } from "vitest";

import {
  calculateQuote,
  normalizeCommercialText,
} from "../../src/features/cotacoes/engine";
import type { CommercialData, QuoteResult, SuccessfulQuote } from "../../src/features/cotacoes/engine/types";
import { commercialDataFixture } from "../fixtures/commercial-data.fixture";
import { baseQuoteInput } from "../fixtures/quote-input.fixture";

function mutableData(): CommercialData {
  return structuredClone(commercialDataFixture);
}

function sudesteTable(data: CommercialData) {
  const table = data.tabelas.find((candidate) => candidate.id === "sudeste-2026-09-30");
  if (!table) throw new Error("Tabela Sudeste atual ausente na fixture.");
  return table;
}

function baseCarRange(data: CommercialData) {
  const range = sudesteTable(data).faixas.find(
    (candidate) =>
      candidate.categoria === "carro" &&
      candidate.fipe_de_centavos <= baseQuoteInput.valor_fipe_centavos &&
      baseQuoteInput.valor_fipe_centavos <= candidate.fipe_ate_centavos,
  );
  if (!range) throw new Error("Faixa de carro para a entrada base ausente.");
  return range;
}

function successful(result: QuoteResult): SuccessfulQuote {
  if (result.status !== "ok") throw new Error(`Esperava cotação válida, recebeu ${result.status}.`);
  return result;
}

function replaceCarRanges(
  data: CommercialData,
  ranges: CommercialData["tabelas"][number]["faixas"],
): void {
  const table = sudesteTable(data);
  table.faixas = [...table.faixas.filter((range) => range.categoria !== "carro"), ...ranges];
  table.teto_centavos.carro = Math.max(...ranges.map((range) => range.fipe_ate_centavos));
}

describe("R1-R3: regional e base", () => {
  it("normaliza a UF para maiúsculas ao determinar a regional", () => {
    expect(calculateQuote({ ...baseQuoteInput, uf: "sp" }, commercialDataFixture)).toMatchObject({
      status: "ok",
      regional: "sudeste",
    });
  });

  it("retorna uf_sem_regional para uma UF desconhecida", () => {
    expect(calculateQuote({ ...baseQuoteInput, uf: "ZZ" }, commercialDataFixture)).toMatchObject({
      status: "erro",
      codigo: "uf_sem_regional",
    });
  });

  it("usa a única regional da base quando a UF está ausente", () => {
    const data = mutableData();
    const base = data.bases.find((candidate) => candidate.id === "ligados-internos");
    if (!base) throw new Error("Base de fixture ausente.");
    base.regionais = ["sudeste"];

    expect(calculateQuote({ ...baseQuoteInput, uf: null }, data)).toMatchObject({
      status: "ok",
      regional: "sudeste",
    });
  });
});

describe("R4: vigência das tabelas", () => {
  it.each([
    ["início da tabela antiga", "2026-09-18", "sudeste-2026-09-18"],
    ["fim da tabela antiga", "2026-09-29", "sudeste-2026-09-18"],
    ["início da tabela atual", "2026-09-30", "sudeste-2026-09-30"],
    ["dia após o fim da tabela antiga", "2026-09-30", "sudeste-2026-09-30"],
    ["dia após o início da tabela atual", "2026-10-01", "sudeste-2026-09-30"],
  ] as const)("seleciona a tabela válida no %s", (_description, date, tableId) => {
    expect(calculateQuote({ ...baseQuoteInput, data: date }, commercialDataFixture)).toMatchObject({
      status: "ok",
      tabela: tableId,
    });
  });

  it("retorna sem_tabela_vigente um dia antes do início da vigência", () => {
    expect(calculateQuote({ ...baseQuoteInput, data: "2026-09-17" }, commercialDataFixture)).toMatchObject({
      status: "erro",
      codigo: "sem_tabela_vigente",
    });
  });

  it("escolhe a tabela com vigente_de mais recente quando há sobreposição", () => {
    const data = mutableData();
    const earlier = data.tabelas.find((table) => table.id === "sudeste-2026-09-18");
    if (!earlier) throw new Error("Tabela histórica ausente na fixture.");
    data.tabelas.push({
      ...structuredClone(earlier),
      id: "sudeste-sintetica-2026-09-20",
      vigente_de: "2026-09-20",
      vigente_ate: null,
    });

    expect(calculateQuote({ ...baseQuoteInput, data: "2026-09-25" }, data)).toMatchObject({
      status: "ok",
      tabela: "sudeste-sintetica-2026-09-20",
    });
  });
});

describe("R5-R9: identificação e classificação do veículo", () => {
  it("direciona caminhão à categoria caminhão sem procurar marca na lista", () => {
    expect(calculateQuote({ ...baseQuoteInput, tipo: "caminhao" }, commercialDataFixture)).toMatchObject({
      status: "fora_da_tabela",
      categoria: "caminhao",
      motivo: "sem_faixa",
    });
  });

  it("retorna nao_coberto quando a configuração não possui categoria de caminhão", () => {
    const data = mutableData();
    data.categorias = data.categorias.filter((category) => category.id !== "caminhao");
    for (const table of data.tabelas) {
      delete table.teto_centavos.caminhao;
      table.faixas = table.faixas.filter((range) => range.categoria !== "caminhao");
    }

    expect(calculateQuote({ ...baseQuoteInput, tipo: "caminhao" }, data)).toMatchObject({
      status: "fora_da_tabela",
      categoria: null,
      motivo: "nao_coberto",
    });
  });

  it("retorna nao_coberto quando a marca e o modelo não estão na lista", () => {
    expect(
      calculateQuote({ ...baseQuoteInput, marca: "Marca sem cadastro", modelo: "Modelo ausente" }, commercialDataFixture),
    ).toMatchObject({
      status: "fora_da_tabela",
      motivo: "nao_coberto",
      categoria: null,
    });
  });

  it("ignora categorias cuja lista não contém a marca procurada", () => {
    const data = mutableData();
    const list = data.listas_de_veiculos[sudesteTable(data).lista_de_veiculos];
    for (const category of data.categorias.filter((item) => item.tipo_veiculo === "carro")) {
      list[category.id] = [{ marca: "Outra marca", ano_minimo: null, familias: [], versoes: [] }];
    }

    expect(calculateQuote(baseQuoteInput, data)).toMatchObject({
      status: "fora_da_tabela",
      motivo: "nao_coberto",
    });
  });

  it("trata categoria ausente na lista como sem veículos cobertos", () => {
    const data = mutableData();
    const list = data.listas_de_veiculos[sudesteTable(data).lista_de_veiculos];
    for (const category of data.categorias.filter((item) => item.tipo_veiculo === "carro")) {
      delete list[category.id];
    }

    expect(calculateQuote(baseQuoteInput, data)).toMatchObject({
      status: "fora_da_tabela",
      motivo: "nao_coberto",
    });
  });

  it("não classifica a marca quando nenhuma versão ou família corresponde", () => {
    const data = mutableData();
    const list = data.listas_de_veiculos[sudesteTable(data).lista_de_veiculos];
    for (const category of data.categorias.filter((item) => item.tipo_veiculo === "carro")) {
      list[category.id] = [{ marca: "Marca de teste", ano_minimo: null, familias: [], versoes: [] }];
    }

    expect(
      calculateQuote({ ...baseQuoteInput, marca: "Marca de teste", modelo: "Modelo ausente" }, data),
    ).toMatchObject({
      status: "fora_da_tabela",
      motivo: "nao_coberto",
    });
  });

  it.each([
    ["VW - VolksWagen", "VWVOLKSWAGEN"],
    ["Toro Freedom 2.0 16V", "TOROFREEDOM2016V"],
    ["  São-Paulo / nº 2  ", "SAOPAULONº2"],
  ])("normaliza marca/modelo %s como %s", (source, expected) => {
    expect(normalizeCommercialText(source)).toBe(expected);
  });
});

describe("R10-R11: faixas e teto", () => {
  it("trata limites inclusivos e faixas adjacentes", () => {
    const data = mutableData();
    const template = sudesteTable(data).faixas.find((range) => range.categoria === "carro");
    if (!template) throw new Error("Faixa de carro ausente na fixture.");
    replaceCarRanges(data, [
      { ...structuredClone(template), fipe_de_centavos: 1_000, fipe_ate_centavos: 1_999 },
      { ...structuredClone(template), fipe_de_centavos: 2_000, fipe_ate_centavos: 2_999 },
    ]);

    const lower = calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: 1_000 }, data);
    const upperFirst = calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: 1_999 }, data);
    const lowerSecond = calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: 2_000 }, data);
    const upper = calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: 2_999 }, data);
    const above = calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: 3_000 }, data);

    expect(lower).toMatchObject({ status: "ok", faixa: [1_000, 1_999] });
    expect(upperFirst).toMatchObject({ status: "ok", faixa: [1_000, 1_999] });
    expect(lowerSecond).toMatchObject({ status: "ok", faixa: [2_000, 2_999] });
    expect(upper).toMatchObject({ status: "ok", faixa: [2_000, 2_999] });
    expect(above).toMatchObject({
      status: "fora_da_tabela",
      motivo: "acima_do_teto",
      teto_centavos: 2_999,
    });
  });

  it("retorna sem_faixa para um valor dentro do teto, mas entre duas faixas", () => {
    const data = mutableData();
    const template = sudesteTable(data).faixas.find((range) => range.categoria === "carro");
    if (!template) throw new Error("Faixa de carro ausente na fixture.");
    replaceCarRanges(data, [
      { ...structuredClone(template), fipe_de_centavos: 1_000, fipe_ate_centavos: 1_999 },
      { ...structuredClone(template), fipe_de_centavos: 2_001, fipe_ate_centavos: 2_999 },
    ]);

    expect(calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: 2_000 }, data)).toMatchObject({
      status: "fora_da_tabela",
      motivo: "sem_faixa",
      teto_centavos: null,
    });
  });

  it("rejeita teto ausente em vez de derivá-lo silenciosamente das faixas", () => {
    const data = mutableData();
    delete sudesteTable(data).teto_centavos.carro;

    expect(calculateQuote(baseQuoteInput, data)).toMatchObject({
      status: "erro",
      codigo: "dados_comerciais_invalidos",
      mensagem: expect.stringContaining("Teto ausente"),
    });
  });
});

describe("R12-R18: planos, valores e serviços", () => {
  it("ordena os planos pela ordem comercial, mesmo se a configuração vier invertida", () => {
    const data = mutableData();
    data.planos.reverse();

    expect(successful(calculateQuote(baseQuoteInput, data)).planos.map((plan) => plan.plano)).toEqual([
      "essencial",
      "principal",
    ]);
  });

  it("retorna sem_plano_na_faixa quando nenhuma mensalidade está configurada", () => {
    const data = mutableData();
    const range = baseCarRange(data);
    range.mensalidades = {};

    expect(calculateQuote(baseQuoteInput, data)).toMatchObject({
      status: "erro",
      codigo: "sem_plano_na_faixa",
    });
  });

  it("retorna erro de configuração se um plano atendido não tiver composição regional", () => {
    const data = mutableData();
    const plan = data.planos.find((candidate) => candidate.id === "essencial");
    if (!plan) throw new Error("Plano Essencial ausente na fixture.");
    delete plan.composicao.sudeste;

    expect(calculateQuote(baseQuoteInput, data)).toMatchObject({
      status: "erro",
      codigo: "dados_comerciais_invalidos",
      mensagem: expect.stringContaining("Composição regional ausente"),
    });
  });

  it("usa a adesão configurada na faixa e faz fallback para a adesão padrão", () => {
    const data = mutableData();
    const table = sudesteTable(data);
    const range = baseCarRange(data);
    range.adesao_centavos = 18_765;
    expect(successful(calculateQuote(baseQuoteInput, data)).adesao_original_centavos).toBe(18_765);

    range.adesao_centavos = null;
    table.adesao_padrao_centavos = 32_100;
    expect(successful(calculateQuote(baseQuoteInput, data)).adesao_original_centavos).toBe(32_100);
  });

  it("retorna rastreador como indicador sem preço", () => {
    const data = mutableData();
    const range = baseCarRange(data);
    range.cobra_rastreador = true;

    const result = successful(calculateQuote(baseQuoteInput, data));
    expect(result.cobra_rastreador).toBe(true);
    expect(result.planos.every((plan) => !("rastreador_centavos" in plan))).toBe(true);
  });

  it("preserva nome, detalhe e ordem dos serviços conforme a composição regional", () => {
    const result = successful(calculateQuote(baseQuoteInput, commercialDataFixture));
    const essential = result.planos.find((plan) => plan.plano === "essencial");
    expect(essential?.servicos[0]).toMatchObject({
      id: "roubo_furto_e_perda_total_100_da_tabela_fipe",
      nome: "Roubo, Furto e Perda Total: 100% da TABELA FIPE",
    });
    expect(essential?.servicos.map((service) => service.id)).toEqual(
      commercialDataFixture.planos.find((plan) => plan.id === "essencial")?.composicao.sudeste.servicos.map(
        (service) => service.servico,
      ),
    );
  });

  it("retorna os serviços distintos configurados em regionais diferentes", () => {
    const southeast = successful(calculateQuote(baseQuoteInput, commercialDataFixture));
    const south = successful(
      calculateQuote({ ...baseQuoteInput, uf: "PR" }, commercialDataFixture),
    );
    const southeastIds = southeast.planos[0].servicos.map((service) => service.id);
    const southIds = south.planos[0].servicos.map((service) => service.id);

    expect(southeastIds).toEqual(
      commercialDataFixture.planos.find((plan) => plan.id === "essencial")?.composicao.sudeste.servicos.map(
        (service) => service.servico,
      ),
    );
    expect(southIds).toEqual(
      commercialDataFixture.planos.find((plan) => plan.id === "essencial")?.composicao.sul.servicos.map(
        (service) => service.servico,
      ),
    );
    expect(southeastIds).not.toEqual(southIds);
  });

  it("permite uma composição regional sem serviços", () => {
    const data = mutableData();
    const plan = data.planos.find((candidate) => candidate.id === "essencial");
    if (!plan) throw new Error("Plano Essencial ausente na fixture.");
    plan.composicao.sudeste.servicos = [];

    const result = successful(calculateQuote(baseQuoteInput, data));
    expect(result.planos.find((candidate) => candidate.plano === "essencial")?.servicos).toEqual([]);
  });
});

describe("R22-R26: cupons, negociação e contrato de resultado", () => {
  it.each([5, 10, 15] as const)("aplica cupom de %i sobre mensalidade com adicional", (coupon) => {
    const result = successful(
      calculateQuote(
        {
          ...baseQuoteInput,
          cupom_pct: coupon,
          adicionais: { essencial: ["vidros_75"] },
        },
        commercialDataFixture,
      ),
    );
    const essential = result.planos.find((plan) => plan.plano === "essencial");
    if (!essential) throw new Error("Plano Essencial ausente no resultado.");
    const subtotal = BigInt(essential.mensalidade_original_centavos + essential.adicionais_centavos);
    const expected = Number((2n * subtotal * BigInt(100 - coupon) + 100n) / 200n);

    expect(result.cupom_pct).toBe(coupon);
    expect(essential.adicionais_centavos).toBe(6_000);
    expect(essential.mensalidade_final_centavos).toBe(expected);
  });

  it("não altera adesão ou participação ao aplicar cupom", () => {
    const inputWithoutCoupon = {
      ...baseQuoteInput,
      plano: "principal",
      adesoes: { principal: 0 },
    };
    const withoutCoupon = successful(calculateQuote(inputWithoutCoupon, commercialDataFixture));
    const withCoupon = successful(
      calculateQuote({ ...inputWithoutCoupon, cupom_pct: 15 }, commercialDataFixture),
    );

    expect(withCoupon.participacao).toEqual(withoutCoupon.participacao);
    expect(withCoupon.adesao_original_centavos).toBe(withoutCoupon.adesao_original_centavos);
    expect(withCoupon.adesao_final_centavos).toBe(withoutCoupon.adesao_final_centavos);
  });

  it("retorna erro explícito quando participação ultrapassa o inteiro seguro", () => {
    const data = mutableData();
    baseCarRange(data).participacao = { tipo: "percentual", bps: Number.MAX_SAFE_INTEGER };

    expect(calculateQuote(baseQuoteInput, data)).toMatchObject({
      status: "erro",
      codigo: "limite_financeiro_excedido",
    });
  });

  it("retorna erro explícito quando mensalidade e adicionais excedem o inteiro seguro", () => {
    const data = mutableData();
    const range = baseCarRange(data);
    const additions = data.planos.find((plan) => plan.id === "essencial")?.composicao.sudeste.adicionais;
    const firstAddition = additions?.[0];
    if (!firstAddition) throw new Error("Adicional de teste ausente na composição.");
    firstAddition.preco_centavos = 1;
    range.mensalidades.essencial = Number.MAX_SAFE_INTEGER;

    expect(
      calculateQuote(
        { ...baseQuoteInput, adicionais: { essencial: [firstAddition.adicional] } },
        data,
      ),
    ).toMatchObject({
      status: "erro",
      codigo: "limite_financeiro_excedido",
    });
  });

  it("retorna erro explícito quando a soma dos adicionais excede o inteiro seguro", () => {
    const data = mutableData();
    const additions = data.planos.find((plan) => plan.id === "essencial")?.composicao.sudeste.adicionais;
    const [first, second] = additions ?? [];
    if (!first || !second) throw new Error("Dois adicionais são necessários para o teste de overflow.");
    first.preco_centavos = Number.MAX_SAFE_INTEGER;
    second.preco_centavos = 1;
    for (const id of [first.adicional, second.adicional]) {
      const additional = data.adicionais.find((item) => item.id === id);
      if (additional) additional.conflita_com = [];
    }

    expect(
      calculateQuote(
        {
          ...baseQuoteInput,
          adicionais: { essencial: [first.adicional, second.adicional] },
        },
        data,
      ),
    ).toMatchObject({
      status: "erro",
      codigo: "limite_financeiro_excedido",
    });
  });

  it("preserva adesões originais e valores negociados por plano", () => {
    const result = successful(
      calculateQuote(
        {
          ...baseQuoteInput,
          plano: "principal",
          adesoes: { essencial: 0, principal: 31_234 },
        },
        commercialDataFixture,
      ),
    );

    expect(result.adesao_original_centavos).toBe(24_999);
    expect(result.adesao_final_centavos).toBe(31_234);
    expect(result.planos.map((plan) => [plan.adesao_original_centavos, plan.adesao_final_centavos])).toEqual([
      [24_999, 0],
      [24_999, 31_234],
    ]);
  });

  it("mantém adesão global original quando nenhum plano é escolhido", () => {
    const result = successful(
      calculateQuote({ ...baseQuoteInput, adesoes: { essencial: 0 } }, commercialDataFixture),
    );

    expect(result.plano_escolhido).toBeNull();
    expect(result.adesao_final_centavos).toBe(result.adesao_original_centavos);
  });

  it("não permite sobrescrever mensalidade enviada como campo extra", () => {
    const maliciousInput = { ...baseQuoteInput, mensalidade_centavos: 1 };
    const result = successful(calculateQuote(maliciousInput, commercialDataFixture));

    expect(result.planos[0].mensalidade_original_centavos).toBe(27_505);
  });

  it.each([
    ["virada de mês", "2026-12-25", "2027-01-01"],
    ["virada de ano", "2026-12-31", "2027-01-07"],
  ])("calcula validade corretamente na %s", (_description, date, expiry) => {
    expect(successful(calculateQuote({ ...baseQuoteInput, data: date }, commercialDataFixture)).valida_ate).toBe(
      expiry,
    );
  });

  it("retorna contexto, cupom, plano e valores necessários ao snapshot sem recalcular", () => {
    const result = successful(
      calculateQuote(
        {
          ...baseQuoteInput,
          plano: "principal",
          cupom_pct: 10,
          adicionais: { principal: ["vidros_75"] },
          adesoes: { principal: 20_000 },
        },
        commercialDataFixture,
      ),
    );

    expect(result).toMatchObject({
      status: "ok",
      contexto: {
        data: baseQuoteInput.data,
        base: baseQuoteInput.base,
        uf: "SP",
        tipo: "carro",
        marca: "Hyundai",
        modelo: baseQuoteInput.modelo,
        ano_modelo: 2018,
        valor_fipe_centavos: 7_782_900,
      },
      cupom_pct: 10,
      plano_escolhido: "principal",
      adesao_original_centavos: 24_999,
      adesao_final_centavos: 20_000,
      valida_ate: "2026-12-21",
    });
    expect(result.planos[1].adicionais).toContainEqual({
      id: "vidros_75",
      nome: expect.any(String),
      preco_centavos: 6_000,
      marcado: true,
    });
    expect(Number.isSafeInteger(result.planos[1].mensalidade_final_centavos)).toBe(true);
  });

  it("é determinístico e não depende da ordem de IDs adicionais", () => {
    const forwardInput = {
      ...baseQuoteInput,
      adicionais: { essencial: ["vidros_75", "carro_reserva_mais_15_dias"] },
    };
    const reverseInput = {
      ...baseQuoteInput,
      adicionais: { essencial: ["carro_reserva_mais_15_dias", "vidros_75"] },
    };
    const forward = calculateQuote(forwardInput, commercialDataFixture);
    const reverse = calculateQuote(reverseInput, commercialDataFixture);

    expect(forward).toEqual(reverse);
    expect(calculateQuote(forwardInput, commercialDataFixture)).toEqual(forward);
  });

  it("mantém participação percentual não decrescente quando FIPE aumenta na mesma faixa", () => {
    const lower = successful(
      calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: 7_782_900 }, commercialDataFixture),
    );
    const higher = successful(
      calculateQuote({ ...baseQuoteInput, valor_fipe_centavos: 7_782_901 }, commercialDataFixture),
    );

    expect(higher.participacao.valor_centavos).toBeGreaterThanOrEqual(lower.participacao.valor_centavos);
  });

  it("não reduz o subtotal ao adicionar um adicional disponível", () => {
    const without = successful(calculateQuote(baseQuoteInput, commercialDataFixture));
    const withAdditional = successful(
      calculateQuote(
        { ...baseQuoteInput, adicionais: { essencial: ["vidros_75"] } },
        commercialDataFixture,
      ),
    );
    const basePlan = without.planos.find((plan) => plan.plano === "essencial");
    const updatedPlan = withAdditional.planos.find((plan) => plan.plano === "essencial");
    if (!basePlan || !updatedPlan) throw new Error("Plano Essencial ausente no resultado.");

    expect(updatedPlan.mensalidade_original_centavos + updatedPlan.adicionais_centavos).toBeGreaterThanOrEqual(
      basePlan.mensalidade_original_centavos,
    );
  });
});
