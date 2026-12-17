import { z } from "zod";

import { validateCommercialData } from "../src/features/cotacoes/engine/validate-commercial-data.ts";
import type { CommercialData } from "../src/features/cotacoes/engine/types.ts";

const money = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const identifier = z.string().min(1).refine((value) => value.trim().length > 0);
const vehicleType = z.enum(["carro", "moto", "caminhao"]);

const commercialDataSchema = z.object({
  versao: identifier,
  moeda: identifier,
  notas: z.array(z.string()),
  regionais: z.array(z.object({
    id: identifier,
    nome: identifier,
    ufs: z.array(z.string().regex(/^[A-Z]{2}$/)),
  }).strict()),
  bases: z.array(z.object({
    id: identifier,
    nome: identifier,
    publico: z.enum(["interno", "externo"]),
    regionais: z.array(identifier),
  }).strict()),
  categorias: z.array(z.object({
    id: identifier,
    nome: identifier,
    tipo_veiculo: vehicleType,
    desempate: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  }).strict()),
  servicos: z.array(z.object({
    id: identifier,
    nome: identifier,
    tipo: identifier,
    descricao: z.string().optional(),
  }).strict()),
  adicionais: z.array(z.object({
    id: identifier,
    nome: identifier,
    preco_centavos: money,
    conflita_com: z.array(identifier),
  }).strict()),
  planos: z.array(z.object({
    id: identifier,
    nome: identifier,
    descricao: z.string(),
    tipo_veiculo: vehicleType,
    ordem: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    regionais: z.array(identifier),
    composicao: z.record(identifier, z.object({
      servicos: z.array(z.object({
        servico: identifier,
        detalhe: z.string().optional(),
      }).strict()),
      adicionais: z.array(z.object({
        adicional: identifier,
        preco_centavos: money,
      }).strict()),
    }).strict()),
  }).strict()),
  tabelas: z.array(z.object({
    id: identifier,
    regional: identifier,
    nome: identifier,
    vigente_de: z.string(),
    vigente_ate: z.string().nullable(),
    adesao_padrao_centavos: money,
    lista_de_veiculos: identifier,
    teto_centavos: z.record(identifier, money),
    faixas: z.array(z.object({
      categoria: identifier,
      fipe_de_centavos: money,
      fipe_ate_centavos: money,
      adesao_centavos: money.nullable(),
      participacao: z.discriminatedUnion("tipo", [
        z.object({ tipo: z.literal("fixa"), centavos: money }).strict(),
        z.object({ tipo: z.literal("percentual"), bps: money }).strict(),
      ]),
      cobra_rastreador: z.boolean(),
      mensalidades: z.record(identifier, money),
    }).strict()),
  }).strict()),
  listas_de_veiculos: z.record(identifier, z.record(identifier, z.array(z.object({
    marca: identifier,
    ano_minimo: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).nullable(),
    familias: z.array(identifier),
    versoes: z.array(identifier),
  }).strict()))),
  casos_de_conferencia: z.object({
    casos: z.array(z.unknown()).length(10),
  }).passthrough(),
}).strict();

export type CommercialImportPayload = {
  metadata: {
    versao: string;
    moeda_descricao: string;
    notas: string[];
  };
  regionais: Array<{ id: string; nome: string }>;
  regional_ufs: Array<{ uf: string; regional_id: string }>;
  bases: Array<{ id: string; nome: string; publico: "interno" | "externo" }>;
  base_regionais: Array<{ base_id: string; regional_id: string }>;
  categorias: Array<{ id: string; nome: string; tipo_veiculo: "carro" | "moto" | "caminhao"; desempate: number }>;
  servicos: Array<{ id: string; nome: string; tipo: string; descricao: string | null }>;
  adicionais: Array<{ id: string; nome: string; preco_centavos: number }>;
  adicional_conflitos: Array<{ adicional_id: string; conflita_com_id: string }>;
  planos: Array<{ id: string; nome: string; descricao: string; tipo_veiculo: "carro" | "moto" | "caminhao"; ordem: number }>;
  plano_regionais: Array<{ plano_id: string; regional_id: string }>;
  plano_regional_servicos: Array<{ plano_id: string; regional_id: string; ordem: number; servico_id: string; detalhe: string | null }>;
  plano_regional_adicionais: Array<{ plano_id: string; regional_id: string; ordem: number; adicional_id: string; preco_centavos: number }>;
  listas_veiculos: Array<{ id: string }>;
  lista_veiculo_marcas: Array<{ lista_id: string; categoria_id: string; ordem: number; marca: string; ano_minimo: number | null }>;
  lista_veiculo_familias: Array<{ lista_id: string; categoria_id: string; ordem_marca: number; ordem: number; familia: string }>;
  lista_veiculo_versoes: Array<{ lista_id: string; categoria_id: string; ordem_marca: number; ordem: number; versao: string }>;
  tabelas_preco: Array<{ id: string; regional_id: string; nome: string; vigente_de: string; vigente_ate: string | null; adesao_padrao_centavos: number; lista_id: string }>;
  tabela_tetos: Array<{ tabela_id: string; categoria_id: string; teto_centavos: number }>;
  faixas_preco: Array<{
    tabela_id: string;
    categoria_id: string;
    ordem: number;
    fipe_de_centavos: number;
    fipe_ate_centavos: number;
    adesao_centavos: number | null;
    participacao_tipo: "fixa" | "percentual";
    participacao_centavos: number | null;
    participacao_bps: number | null;
    cobra_rastreador: boolean;
  }>;
  faixa_mensalidades: Array<{ tabela_id: string; categoria_id: string; fipe_de_centavos: number; plano_id: string; mensalidade_centavos: number }>;
};

export interface CommercialImportCounts {
  regionais: number;
  bases: number;
  categorias: number;
  servicos: number;
  adicionais: number;
  planos: number;
  tabelas_preco: number;
  faixas_preco: number;
  listas_veiculos: number;
  lista_veiculo_marcas: number;
  lista_veiculo_familias: number;
  lista_veiculo_versoes: number;
}

export class CommercialDataImportError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Dados comerciais inválidos:\n${issues.map((issue) => `- ${issue}`).join("\n")}`);
    this.name = "CommercialDataImportError";
    this.issues = issues;
  }
}

function assertUnique(values: string[], label: string, issues: string[]): void {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) issues.push(`${label}: chave duplicada ${value}.`);
    seen.add(value);
  }
}

function validateImportRelations(data: CommercialData, issues: string[]): void {
  for (const base of data.bases) {
    assertUnique(base.regionais, `bases.${base.id}.regionais`, issues);
  }
  for (const additional of data.adicionais) {
    assertUnique(additional.conflita_com, `adicionais.${additional.id}.conflita_com`, issues);
    if (additional.conflita_com.includes(additional.id)) {
      issues.push(`adicionais.${additional.id}: conflito com o próprio adicional.`);
    }
  }
  const categoryIds = new Set(data.categorias.map((category) => category.id));
  const listIds = new Set(Object.keys(data.listas_de_veiculos));
  for (const [listId, categories] of Object.entries(data.listas_de_veiculos)) {
    for (const categoryId of Object.keys(categories)) {
      if (!categoryIds.has(categoryId)) {
        issues.push(`listas_de_veiculos.${listId}: categoria inexistente ${categoryId}.`);
      }
    }
  }
  for (const plan of data.planos) {
    assertUnique(plan.regionais, `planos.${plan.id}.regionais`, issues);
    for (const [regionalId, composition] of Object.entries(plan.composicao)) {
      if (!plan.regionais.includes(regionalId)) {
        issues.push(`planos.${plan.id}.composicao.${regionalId}: regional não atendida pelo plano.`);
      }
      assertUnique(
        composition.servicos.map((entry) => entry.servico),
        `planos.${plan.id}.composicao.${regionalId}.servicos`,
        issues,
      );
      assertUnique(
        composition.adicionais.map((entry) => entry.adicional),
        `planos.${plan.id}.composicao.${regionalId}.adicionais`,
        issues,
      );
    }
  }
  for (const table of data.tabelas) {
    if (!listIds.has(table.lista_de_veiculos)) {
      issues.push(`tabelas.${table.id}: lista de veículos inexistente ${table.lista_de_veiculos}.`);
    }
  }
}

export function prepareCommercialImport(input: unknown): {
  payload: CommercialImportPayload;
  counts: CommercialImportCounts;
} {
  const parsed = commercialDataSchema.safeParse(input);
  if (!parsed.success) {
    throw new CommercialDataImportError(
      parsed.error.issues.map((issue) => `${issue.path.join(".") || "raiz"}: ${issue.message}`),
    );
  }

  const data = parsed.data satisfies CommercialData;
  const issues = validateCommercialData(data).map((issue) => `${issue.path}: ${issue.message}`);
  validateImportRelations(data, issues);
  if (issues.length > 0) throw new CommercialDataImportError(issues);

  const regionais = data.regionais.map(({ id, nome }) => ({ id, nome }));
  const regional_ufs = data.regionais.flatMap((regional) =>
    regional.ufs.map((uf) => ({ uf, regional_id: regional.id })),
  );
  const bases = data.bases.map(({ id, nome, publico }) => ({ id, nome, publico }));
  const base_regionais = data.bases.flatMap((base) =>
    base.regionais.map((regional_id) => ({ base_id: base.id, regional_id })),
  );
  const adicionais = data.adicionais.map(({ id, nome, preco_centavos }) => ({ id, nome, preco_centavos }));
  const adicional_conflitos = data.adicionais.flatMap((additional) =>
    additional.conflita_com.map((conflita_com_id) => ({ adicional_id: additional.id, conflita_com_id })),
  );
  const planos = data.planos.map(({ id, nome, descricao, tipo_veiculo, ordem }) => ({
    id, nome, descricao, tipo_veiculo, ordem,
  }));
  const plano_regionais = data.planos.flatMap((plan) =>
    plan.regionais.map((regional_id) => ({ plano_id: plan.id, regional_id })),
  );
  const plano_regional_servicos = data.planos.flatMap((plan) =>
    Object.entries(plan.composicao).flatMap(([regional_id, composition]) =>
      composition.servicos.map((service, index) => ({
        plano_id: plan.id,
        regional_id,
        ordem: index + 1,
        servico_id: service.servico,
        detalhe: service.detalhe ?? null,
      })),
    ),
  );
  const plano_regional_adicionais = data.planos.flatMap((plan) =>
    Object.entries(plan.composicao).flatMap(([regional_id, composition]) =>
      composition.adicionais.map((additional, index) => ({
        plano_id: plan.id,
        regional_id,
        ordem: index + 1,
        adicional_id: additional.adicional,
        preco_centavos: additional.preco_centavos,
      })),
    ),
  );

  const listas_veiculos = Object.keys(data.listas_de_veiculos).map((id) => ({ id }));
  const lista_veiculo_marcas: CommercialImportPayload["lista_veiculo_marcas"] = [];
  const lista_veiculo_familias: CommercialImportPayload["lista_veiculo_familias"] = [];
  const lista_veiculo_versoes: CommercialImportPayload["lista_veiculo_versoes"] = [];
  for (const [lista_id, categories] of Object.entries(data.listas_de_veiculos)) {
    for (const [categoria_id, entries] of Object.entries(categories)) {
      entries.forEach((entry, entryIndex) => {
        const ordem_marca = entryIndex + 1;
        lista_veiculo_marcas.push({
          lista_id,
          categoria_id,
          ordem: ordem_marca,
          marca: entry.marca,
          ano_minimo: entry.ano_minimo,
        });
        entry.familias.forEach((familia, index) => {
          lista_veiculo_familias.push({
            lista_id,
            categoria_id,
            ordem_marca,
            ordem: index + 1,
            familia,
          });
        });
        entry.versoes.forEach((versao, index) => {
          lista_veiculo_versoes.push({
            lista_id,
            categoria_id,
            ordem_marca,
            ordem: index + 1,
            versao,
          });
        });
      });
    }
  }

  const tabelas_preco = data.tabelas.map((table) => ({
    id: table.id,
    regional_id: table.regional,
    nome: table.nome,
    vigente_de: table.vigente_de,
    vigente_ate: table.vigente_ate,
    adesao_padrao_centavos: table.adesao_padrao_centavos,
    lista_id: table.lista_de_veiculos,
  }));
  const tabela_tetos = data.tabelas.flatMap((table) =>
    Object.entries(table.teto_centavos).map(([categoria_id, teto_centavos]) => ({
      tabela_id: table.id,
      categoria_id,
      teto_centavos,
    })),
  );
  const faixas_preco: CommercialImportPayload["faixas_preco"] = [];
  const faixa_mensalidades: CommercialImportPayload["faixa_mensalidades"] = [];
  for (const table of data.tabelas) {
    table.faixas.forEach((range, index) => {
      faixas_preco.push({
        tabela_id: table.id,
        categoria_id: range.categoria,
        ordem: index + 1,
        fipe_de_centavos: range.fipe_de_centavos,
        fipe_ate_centavos: range.fipe_ate_centavos,
        adesao_centavos: range.adesao_centavos,
        participacao_tipo: range.participacao.tipo,
        participacao_centavos: range.participacao.tipo === "fixa" ? range.participacao.centavos : null,
        participacao_bps: range.participacao.tipo === "percentual" ? range.participacao.bps : null,
        cobra_rastreador: range.cobra_rastreador,
      });
      for (const [plano_id, mensalidade_centavos] of Object.entries(range.mensalidades)) {
        faixa_mensalidades.push({
          tabela_id: table.id,
          categoria_id: range.categoria,
          fipe_de_centavos: range.fipe_de_centavos,
          plano_id,
          mensalidade_centavos,
        });
      }
    });
  }

  const payload: CommercialImportPayload = {
    metadata: { versao: data.versao, moeda_descricao: data.moeda, notas: data.notas },
    regionais,
    regional_ufs,
    bases,
    base_regionais,
    categorias: data.categorias,
    servicos: data.servicos.map(({ id, nome, tipo, descricao }) => ({
      id,
      nome,
      tipo,
      descricao: descricao ?? null,
    })),
    adicionais,
    adicional_conflitos,
    planos,
    plano_regionais,
    plano_regional_servicos,
    plano_regional_adicionais,
    listas_veiculos,
    lista_veiculo_marcas,
    lista_veiculo_familias,
    lista_veiculo_versoes,
    tabelas_preco,
    tabela_tetos,
    faixas_preco,
    faixa_mensalidades,
  };

  return {
    payload,
    counts: {
      regionais: regionais.length,
      bases: bases.length,
      categorias: data.categorias.length,
      servicos: data.servicos.length,
      adicionais: adicionais.length,
      planos: planos.length,
      tabelas_preco: tabelas_preco.length,
      faixas_preco: faixas_preco.length,
      listas_veiculos: listas_veiculos.length,
      lista_veiculo_marcas: lista_veiculo_marcas.length,
      lista_veiculo_familias: lista_veiculo_familias.length,
      lista_veiculo_versoes: lista_veiculo_versoes.length,
    },
  };
}

const importStatsSchema = z.object({
  importados: z.number().int().nonnegative(),
  atualizados: z.number().int().nonnegative(),
  ignorados: z.number().int().nonnegative(),
});

export const commercialImportReportSchema = z.object({
  importacao_id: z.number().int().positive(),
  source_sha256: z.string().regex(/^[0-9a-f]{64}$/),
  detalhes: z.record(z.string(), importStatsSchema),
  totais: importStatsSchema.extend({ erros: z.number().int().nonnegative() }),
  banco: z.record(z.string(), z.number().int().nonnegative()),
});

export type CommercialImportReport = z.infer<typeof commercialImportReportSchema>;

export async function executeCommercialImport(
  payload: CommercialImportPayload,
  sourceHash: string,
  callRpc: (args: { p_payload: CommercialImportPayload; p_source_sha256: string }) => Promise<{
    data: unknown;
    error: { message: string } | null;
  }>,
): Promise<CommercialImportReport> {
  const { data, error } = await callRpc({ p_payload: payload, p_source_sha256: sourceHash });
  if (error) throw new Error(`Importação transacional falhou; nenhum dado foi confirmado: ${error.message}`);
  const report = commercialImportReportSchema.parse(data);
  if (report.source_sha256 !== sourceHash) {
    throw new Error("O banco retornou um hash de origem diferente do arquivo enviado.");
  }
  if (report.totais.erros > 0) {
    throw new Error(`A importação reportou ${report.totais.erros} erro(s).`);
  }
  return report;
}
