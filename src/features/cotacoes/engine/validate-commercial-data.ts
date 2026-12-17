import type { CommercialData } from "./types";

export interface CommercialDataIssue {
  path: string;
  message: string;
}

function isMoney(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

/** Validação para importação/publicação da configuração, não para cada cotação. */
export function validateCommercialData(data: CommercialData): CommercialDataIssue[] {
  const issues: CommercialDataIssue[] = [];
  const unique = (items: Array<{ id: string }>, path: string) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      if (!item.id?.trim()) issues.push({ path: `${path}[${index}].id`, message: "ID obrigatório." });
      else if (seen.has(item.id)) issues.push({ path: `${path}[${index}].id`, message: `ID duplicado: ${item.id}.` });
      seen.add(item.id);
    });
  };
  unique(data.regionais, "regionais"); unique(data.bases, "bases"); unique(data.categorias, "categorias");
  unique(data.servicos, "servicos"); unique(data.adicionais, "adicionais"); unique(data.planos, "planos"); unique(data.tabelas, "tabelas");

  const regionalIds = new Set(data.regionais.map(x => x.id));
  const categoryIds = new Set(data.categorias.map(x => x.id));
  const serviceIds = new Set(data.servicos.map(x => x.id));
  const additionalIds = new Set(data.adicionais.map(x => x.id));
  const planIds = new Set(data.planos.map(x => x.id));
  const listIds = new Set(Object.keys(data.listas_de_veiculos));

  const ufOwners = new Map<string, string>();
  data.regionais.forEach((regional, i) => regional.ufs.forEach((uf, j) => {
    const owner = ufOwners.get(uf);
    if (owner) {
      issues.push({ path: `regionais[${i}].ufs[${j}]`, message: `UF duplicada em ${owner} e ${regional.id}: ${uf}.` });
    } else {
      ufOwners.set(uf, regional.id);
    }
  }));
  data.servicos.forEach((service, i) => {
    if (!service.nome.trim()) issues.push({ path: `servicos[${i}].nome`, message: "Nome do serviço obrigatório." });
  });
  data.bases.forEach((base, i) => base.regionais.forEach(id => {
    if (!regionalIds.has(id)) issues.push({ path: `bases[${i}].regionais`, message: `Regional inexistente: ${id}.` });
  }));
  data.adicionais.forEach((item, i) => {
    if (!item.nome.trim()) issues.push({ path: `adicionais[${i}].nome`, message: "Nome do adicional obrigatório." });
    if (!isMoney(item.preco_centavos)) issues.push({ path: `adicionais[${i}].preco_centavos`, message: "Preço deve ser inteiro seguro não negativo." });
    item.conflita_com.forEach(id => { if (!additionalIds.has(id)) issues.push({ path: `adicionais[${i}].conflita_com`, message: `Adicional inexistente: ${id}.` }); });
  });
  data.planos.forEach((plan, i) => {
    plan.regionais.forEach(id => { if (!regionalIds.has(id)) issues.push({ path: `planos[${i}].regionais`, message: `Regional inexistente: ${id}.` }); });
    plan.regionais.forEach(id => {
      if (regionalIds.has(id) && !plan.composicao[id]) {
        issues.push({ path: `planos[${i}].composicao.${id}`, message: `Composição regional ausente: ${id}.` });
      }
    });
    Object.entries(plan.composicao).forEach(([regional, composition]) => {
      if (!regionalIds.has(regional)) issues.push({ path: `planos[${i}].composicao.${regional}`, message: "Regional inexistente." });
      composition.servicos.forEach((entry, j) => { if (!serviceIds.has(entry.servico)) issues.push({ path: `planos[${i}].composicao.${regional}.servicos[${j}]`, message: `Serviço inexistente: ${entry.servico}.` }); });
      composition.adicionais.forEach((entry, j) => {
        if (!additionalIds.has(entry.adicional)) issues.push({ path: `planos[${i}].composicao.${regional}.adicionais[${j}]`, message: `Adicional inexistente: ${entry.adicional}.` });
        if (!isMoney(entry.preco_centavos)) issues.push({ path: `planos[${i}].composicao.${regional}.adicionais[${j}].preco_centavos`, message: "Preço deve ser inteiro seguro não negativo." });
      });
    });
  });
  data.tabelas.forEach((table, i) => {
    if (!regionalIds.has(table.regional)) issues.push({ path: `tabelas[${i}].regional`, message: "Regional inexistente." });
    if (!listIds.has(table.lista_de_veiculos)) issues.push({ path: `tabelas[${i}].lista_de_veiculos`, message: "Lista de veículos inexistente." });
    if (!isDate(table.vigente_de) || (table.vigente_ate !== null && !isDate(table.vigente_ate)) || (table.vigente_ate !== null && table.vigente_de > table.vigente_ate)) issues.push({ path: `tabelas[${i}].vigencia`, message: "Período de vigência inválido." });
    if (!isMoney(table.adesao_padrao_centavos)) issues.push({ path: `tabelas[${i}].adesao_padrao_centavos`, message: "Adesão padrão inválida." });
    Object.entries(table.teto_centavos).forEach(([category, value]) => {
      if (!categoryIds.has(category)) issues.push({ path: `tabelas[${i}].teto_centavos.${category}`, message: "Categoria inexistente." });
      if (!isMoney(value)) issues.push({ path: `tabelas[${i}].teto_centavos.${category}`, message: "Teto inválido." });
    });
    table.faixas.forEach((range, j) => {
      const path = `tabelas[${i}].faixas[${j}]`;
      if (!categoryIds.has(range.categoria)) issues.push({ path: `${path}.categoria`, message: "Categoria inexistente." });
      if (!isMoney(range.fipe_de_centavos) || !isMoney(range.fipe_ate_centavos) || range.fipe_de_centavos > range.fipe_ate_centavos) issues.push({ path, message: "Limites da faixa inválidos." });
      if (range.adesao_centavos !== null && !isMoney(range.adesao_centavos)) issues.push({ path: `${path}.adesao_centavos`, message: "Adesão da faixa inválida." });
      if (range.participacao.tipo === "fixa" && !isMoney(range.participacao.centavos)) issues.push({ path: `${path}.participacao`, message: "Participação fixa inválida." });
      if (range.participacao.tipo === "percentual" && (!Number.isSafeInteger(range.participacao.bps) || range.participacao.bps < 0)) issues.push({ path: `${path}.participacao.bps`, message: "Percentual em bps inválido." });
      Object.entries(range.mensalidades).forEach(([plan, value]) => {
        if (!planIds.has(plan)) issues.push({ path: `${path}.mensalidades.${plan}`, message: "Plano inexistente." });
        if (!isMoney(value)) issues.push({ path: `${path}.mensalidades.${plan}`, message: "Mensalidade inválida." });
      });
    });
    const rangedCategories = new Set(table.faixas.map((range) => range.categoria));
    rangedCategories.forEach((category) => {
      if (!Object.hasOwn(table.teto_centavos, category)) {
        issues.push({ path: `tabelas[${i}].teto_centavos.${category}`, message: "Teto ausente para categoria com faixas." });
      } else {
        const categoryRanges = table.faixas.filter((range) => range.categoria === category);
        const expectedCeiling = Math.max(...categoryRanges.map((range) => range.fipe_ate_centavos));
        if (table.teto_centavos[category] !== expectedCeiling) {
          issues.push({ path: `tabelas[${i}].teto_centavos.${category}`, message: "Teto diferente do limite máximo das faixas." });
        }
      }
    });
    const grouped = new Map<string, typeof table.faixas>();
    table.faixas.forEach(range => grouped.set(range.categoria, [...(grouped.get(range.categoria) ?? []), range]));
    grouped.forEach((ranges, category) => {
      const ordered = [...ranges].sort((a,b) => a.fipe_de_centavos - b.fipe_de_centavos);
      for (let j = 1; j < ordered.length; j++) if (ordered[j].fipe_de_centavos <= ordered[j-1].fipe_ate_centavos) {
        issues.push({ path: `tabelas[${i}].faixas.${category}`, message: "Faixas sobrepostas." }); break;
      }
    });
  });
  return issues;
}
