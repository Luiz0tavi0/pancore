import { describe, expect, it } from "vitest";

import { validateCommercialData } from "../../src/features/cotacoes/engine";
import type { CommercialData } from "../../src/features/cotacoes/engine/types";
import { commercialDataFixture } from "../fixtures/commercial-data.fixture";

type Mutation = (data: CommercialData) => void;

const invalidConfigurations: Array<[string, Mutation, string]> = [
  ["empty identifiers", (data) => { data.regionais[0].id = " "; }, "ID obrigatório"],
  ["duplicate identifiers", (data) => { data.regionais[1].id = data.regionais[0].id; }, "ID duplicado"],
  ["duplicate UF ownership", (data) => { data.regionais[1].ufs.push(data.regionais[0].ufs[0]); }, "UF duplicada"],
  ["blank service name", (data) => { data.servicos[0].nome = " "; }, "Nome do serviço obrigatório"],
  ["unknown base regional", (data) => { data.bases[0].regionais.push("inexistente"); }, "Regional inexistente"],
  ["blank additional name", (data) => { data.adicionais[0].nome = ""; }, "Nome do adicional obrigatório"],
  ["non-number additional price", (data) => {
    Object.defineProperty(data.adicionais[0], "preco_centavos", { value: "inválido" });
  }, "Preço deve ser inteiro seguro"],
  ["fractional additional price", (data) => { data.adicionais[0].preco_centavos = 1.5; }, "Preço deve ser inteiro seguro"],
  ["negative additional price", (data) => { data.adicionais[0].preco_centavos = -1; }, "Preço deve ser inteiro seguro"],
  ["unknown additional conflict", (data) => { data.adicionais[0].conflita_com.push("inexistente"); }, "Adicional inexistente"],
  ["unknown plan regional", (data) => { data.planos[0].regionais.push("inexistente"); }, "Regional inexistente"],
  ["missing regional composition", (data) => { delete data.planos[0].composicao[data.planos[0].regionais[0]]; }, "Composição regional ausente"],
  ["unknown composition regional", (data) => { data.planos[0].composicao.inexistente = { servicos: [], adicionais: [] }; }, "Regional inexistente"],
  ["unknown service in composition", (data) => { data.planos[0].composicao.sudeste.servicos.push({ servico: "inexistente" }); }, "Serviço inexistente"],
  ["unknown additional in composition", (data) => { data.planos[0].composicao.sudeste.adicionais.push({ adicional: "inexistente", preco_centavos: 0 }); }, "Adicional inexistente"],
  ["fractional composition price", (data) => { data.planos[0].composicao.sudeste.adicionais[0].preco_centavos = 1.5; }, "Preço deve ser inteiro seguro"],
  ["unknown table regional", (data) => { data.tabelas[0].regional = "inexistente"; }, "Regional inexistente"],
  ["unknown vehicle list", (data) => { data.tabelas[0].lista_de_veiculos = "inexistente"; }, "Lista de veículos inexistente"],
  ["invalid start-date format", (data) => { data.tabelas[0].vigente_de = "2026-9-01"; }, "Período de vigência inválido"],
  ["invalid calendar start date", (data) => { data.tabelas[0].vigente_de = "2026-02-29"; }, "Período de vigência inválido"],
  ["invalid end-date format", (data) => { data.tabelas[0].vigente_ate = "2026-9-30"; }, "Período de vigência inválido"],
  ["end before start", (data) => { data.tabelas[0].vigente_de = "2026-09-30"; data.tabelas[0].vigente_ate = "2026-09-29"; }, "Período de vigência inválido"],
  ["invalid default adhesion", (data) => { data.tabelas[0].adesao_padrao_centavos = -1; }, "Adesão padrão inválida"],
  ["unknown ceiling category", (data) => { data.tabelas[0].teto_centavos.inexistente = 1; }, "Categoria inexistente"],
  ["invalid ceiling amount", (data) => { data.tabelas[0].teto_centavos.carro = -1; }, "Teto inválido"],
  ["ceiling absent for ranged category", (data) => { delete data.tabelas[0].teto_centavos.carro; }, "Teto ausente"],
  ["ceiling differs from maximum range", (data) => { data.tabelas[0].teto_centavos.carro += 1; }, "Teto diferente"],
  ["unknown range category", (data) => { data.tabelas[0].faixas[0].categoria = "inexistente"; }, "Categoria inexistente"],
  ["negative range lower bound", (data) => { data.tabelas[0].faixas[0].fipe_de_centavos = -1; }, "Limites da faixa inválidos"],
  ["range lower bound exceeds upper bound", (data) => { data.tabelas[0].faixas[0].fipe_de_centavos = data.tabelas[0].faixas[0].fipe_ate_centavos + 1; }, "Limites da faixa inválidos"],
  ["invalid range adhesion", (data) => { data.tabelas[0].faixas[0].adesao_centavos = -1; }, "Adesão da faixa inválida"],
  ["invalid fixed participation", (data) => { data.tabelas[0].faixas[0].participacao = { tipo: "fixa", centavos: -1 }; }, "Participação fixa inválida"],
  ["invalid percentage participation", (data) => { data.tabelas[0].faixas[0].participacao = { tipo: "percentual", bps: -1 }; }, "Percentual em bps inválido"],
  ["unknown monthly plan", (data) => { data.tabelas[0].faixas[0].mensalidades.inexistente = 1; }, "Plano inexistente"],
  ["invalid monthly amount", (data) => { data.tabelas[0].faixas[0].mensalidades.essencial = -1; }, "Mensalidade inválida"],
  ["overlapping ranges", (data) => {
    const range = structuredClone(data.tabelas[0].faixas[0]);
    data.tabelas[0].faixas.push(range);
  }, "Faixas sobrepostas"],
];

describe("integridade dos dados comerciais", () => {
  it("aceita os dados oficiais", () => {
    expect(validateCommercialData(commercialDataFixture)).toEqual([]);
  });

  it.each(invalidConfigurations)("rejeita configuração com %s", (_description, mutate, expectedMessage) => {
    const data = structuredClone(commercialDataFixture);
    mutate(data);

    expect(validateCommercialData(data).some((issue) => issue.message.includes(expectedMessage))).toBe(true);
  });
});
