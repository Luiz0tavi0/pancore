//src/features/cotacoes/engine/types.ts

export type VehicleType = "carro" | "moto" | "caminhao";

export interface CommercialData {
  regionais: Array<{ id: string; nome: string; ufs: string[] }>;
  bases: Array<{ id: string; nome: string; regionais: string[] }>;
  categorias: Array<{ id: string; nome: string; tipo_veiculo: VehicleType; desempate: number }>;
  servicos: Array<{ id: string; nome: string; tipo: string }>;
  adicionais: Array<{ id: string; nome: string; preco_centavos: number; conflita_com: string[] }>;
  planos: Array<{
    id: string; nome: string; descricao: string; tipo_veiculo: VehicleType; ordem: number; regionais: string[];
    composicao: Record<string, {
      servicos: Array<{ servico: string; detalhe?: string }>;
      adicionais: Array<{ adicional: string; preco_centavos: number }>;
    }>;
  }>;
  tabelas: Array<{
    id: string; regional: string; nome: string; vigente_de: string; vigente_ate: string | null;
    adesao_padrao_centavos: number; lista_de_veiculos: string; teto_centavos: Record<string, number>;
    faixas: Array<{
      categoria: string; fipe_de_centavos: number; fipe_ate_centavos: number; adesao_centavos: number | null;
      participacao: { tipo: "fixa"; centavos: number } | { tipo: "percentual"; bps: number };
      cobra_rastreador: boolean; mensalidades: Record<string, number>;
    }>;
  }>;
  listas_de_veiculos: Record<string, Record<string, Array<{
    marca: string; ano_minimo: number | null; familias: string[]; versoes: string[];
  }>>>;
}

export interface QuoteInput {
  data: string; base: string; uf?: string | null; tipo: VehicleType; marca: string; modelo: string;
  ano_modelo: number | null; valor_fipe_centavos: number; plano?: string | null;
  adicionais?: Record<string, string[]>; adesoes?: Record<string, number>; cupom_pct?: number | null;
}

export interface BusinessError {
  status: "erro";
  codigo: "entrada_invalida" | "base_inexistente" | "uf_sem_regional" | "uf_obrigatoria" |
  "regional_fora_da_base" | "sem_tabela_vigente" | "sem_plano_na_faixa" | "plano_indisponivel" |
  "adicionais_conflitantes" | "dados_comerciais_invalidos" | "limite_financeiro_excedido";
  mensagem: string;
}

export interface OutOfTableQuote {
  status: "fora_da_tabela"; regional: string; tabela: string; categoria: string | null;
  motivo: "nao_coberto" | "ano_nao_coberto" | "sem_faixa" | "acima_do_teto";
  teto_centavos: number | null; cobre_desde: number | null;
}

export type QuoteParticipation =
  | { tipo: "fixa"; bps: null; valor_centavos: number }
  | { tipo: "percentual"; bps: number; valor_centavos: number };

export interface QuoteAdditionalSnapshot {
  id: string; nome: string; preco_centavos: number; marcado: boolean;
}

export interface SuccessfulQuote {
  status: "ok"; regional: string; tabela: string; categoria: string; faixa: [number, number];
  participacao: QuoteParticipation; cobra_rastreador: boolean;
  adesao_original_centavos: number; adesao_final_centavos: number;
  contexto: {
    data: string; base: string; uf: string | null; tipo: VehicleType; marca: string; modelo: string;
    ano_modelo: number | null; valor_fipe_centavos: number;
  };
  cupom_pct: number | null;
  plano_escolhido: string | null;
  planos: Array<{
    plano: string; nome: string; selecionado: boolean;
    servicos: Array<{ id: string; nome: string; detalhe?: string }>;
    adicionais: QuoteAdditionalSnapshot[];
    mensalidade_original_centavos: number; adicionais_centavos: number; mensalidade_final_centavos: number;
    adesao_original_centavos: number; adesao_final_centavos: number;
  }>;
  valida_ate: string;
}

export type QuoteResult = BusinessError | OutOfTableQuote | SuccessfulQuote;
