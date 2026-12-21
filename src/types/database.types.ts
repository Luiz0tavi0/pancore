
export type ProfileRole = "administrador" | "vendedor";
export type VehicleType = "carro" | "moto" | "caminhao";

export type NegotiationStage =
  | "novo_lead"
  | "cotacao"
  | "em_negociacao"
  | "venda"
  | "perdida";

export type FipeProvider = "parallelum" | "brasilapi" | "manual";
export type FipeOrigin = "api" | "manual";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      profiles: Table<
        {
          id: string;
          nome: string;
          whatsapp: string | null;
          role: ProfileRole;
          base_id: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          nome: string;
          whatsapp?: string | null;
          role?: ProfileRole;
          base_id?: string | null;
          created_at?: string;
          updated_at?: string;
        },
        {
          nome?: string;
          whatsapp?: string | null;
          role?: ProfileRole;
          base_id?: string | null;
          updated_at?: string;
        }
      >;
      propostas: Table<
        {
          id: string;
          cotacao_id: string;
          owner_id: string;
          token_hash: string;
          public_snapshot: Json;
          valida_ate: string;
          revoked_at: string | null;
          created_at: string;
        },
        {
          id?: string;
          cotacao_id: string;
          owner_id: string;
          token_hash: string;
          public_snapshot: Json;
          valida_ate: string;
          revoked_at?: string | null;
          created_at?: string;
        },
        {
          cotacao_id?: string;
          owner_id?: string;
          token_hash?: string;
          public_snapshot?: Json;
          valida_ate?: string;
          revoked_at?: string | null;
        }
      >;
      bases: Table<
        {
          id: string;
          nome: string;
          publico: string;
          created_at: string;
          updated_at: string;
        },
        {
          id: string;
          nome: string;
          publico: string;
          created_at?: string;
          updated_at?: string;
        },
        {
          id?: string;
          nome?: string;
          publico?: string;
          updated_at?: string;
        }
      >;

      regional_ufs: Table<
        {
          uf: string;
          regional_id: string;
        },
        {
          uf: string;
          regional_id: string;
        },
        never
      >;

      clientes: Table<
        {
          id: string;
          owner_id: string;
          nome: string;
          celular: string;
          email: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          owner_id: string;
          nome: string;
          celular: string;
          email?: string | null;
          created_at?: string;
          updated_at?: string;
        },
        {
          nome?: string;
          celular?: string;
          email?: string | null;
          updated_at?: string;
        }
      >;

      veiculos: Table<
        {
          id: string;
          owner_id: string;
          placa: string | null;
          tipo: VehicleType;
          marca: string;
          modelo: string;
          ano_modelo: number | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          owner_id: string;
          placa?: string | null;
          tipo: VehicleType;
          marca: string;
          modelo: string;
          ano_modelo?: number | null;
          created_at?: string;
          updated_at?: string;
        },
        {
          placa?: string | null;
          tipo?: VehicleType;
          marca?: string;
          modelo?: string;
          ano_modelo?: number | null;
          updated_at?: string;
        }
      >;

      negociacoes: Table<
        {
          id: string;
          owner_id: string;
          cliente_id: string;
          veiculo_id: string;
          base_id: string;
          uf_circulacao: string;
          etapa: NegotiationStage;
          valor_fipe_centavos: number | null;
          fipe_codigo: string | null;
          fipe_referencia_codigo: string | null;
          fipe_referencia_mes: string | null;
          fipe_provedor: FipeProvider | null;
          fipe_origem: FipeOrigin | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: string;
          owner_id: string;
          cliente_id: string;
          veiculo_id: string;
          base_id: string;
          uf_circulacao: string;
          etapa: NegotiationStage;
          valor_fipe_centavos?: number | null;
          fipe_codigo?: string | null;
          fipe_referencia_codigo?: string | null;
          fipe_referencia_mes?: string | null;
          fipe_provedor?: FipeProvider | null;
          fipe_origem?: FipeOrigin | null;
          created_at?: string;
          updated_at?: string;
        },
        {
          cliente_id?: string;
          veiculo_id?: string;
          uf_circulacao?: string;
          etapa?: NegotiationStage;
          valor_fipe_centavos?: number | null;
          fipe_codigo?: string | null;
          fipe_referencia_codigo?: string | null;
          fipe_referencia_mes?: string | null;
          fipe_provedor?: FipeProvider | null;
          fipe_origem?: FipeOrigin | null;
          updated_at?: string;
        }
      >;

      cotacoes: Table<
        {
          id: string;
          numero: number;
          negociacao_id: string;
          owner_id: string;
          responsavel_id: string;
          data_cotacao: string;
          resultado_status: "ok" | "fora_da_tabela";
          motivo_fora_tabela:
          | "nao_coberto"
          | "ano_nao_coberto"
          | "sem_faixa"
          | "acima_do_teto"
          | null;
          valor_fipe_centavos: number;
          fipe_codigo: string | null;
          fipe_referencia_codigo: string | null;
          fipe_referencia_mes: string | null;
          fipe_provedor: FipeProvider | null;
          fipe_origem: FipeOrigin | null;
          snapshot: Json;
          idempotency_key: string | null;
          created_at: string;
        },
        {
          id?: string;
          negociacao_id: string;
          owner_id: string;
          responsavel_id: string;
          data_cotacao: string;
          resultado_status: "ok" | "fora_da_tabela";
          motivo_fora_tabela?:
          | "nao_coberto"
          | "ano_nao_coberto"
          | "sem_faixa"
          | "acima_do_teto"
          | null;
          valor_fipe_centavos: number;
          fipe_codigo?: string | null;
          fipe_referencia_codigo?: string | null;
          fipe_referencia_mes?: string | null;
          fipe_provedor?: FipeProvider | null;
          fipe_origem?: FipeOrigin | null;
          snapshot: Json;
          idempotency_key?: string | null;
          created_at?: string;
        },
        never
      >;
    };

    Views: {
      [_ in never]: never;
    };

    Functions: {
      admin_set_profile_base: {
        Args: {
          p_profile_id: string;
          p_base_id: string | null;
        };
        Returns: undefined;
      };

      create_negotiation: {
        Args: {
          p_existing_cliente_id: string | null;
          p_cliente_nome: string | null;
          p_cliente_celular: string | null;
          p_cliente_email: string | null;
          p_existing_veiculo_id: string | null;
          p_veiculo_placa: string | null;
          p_veiculo_tipo: VehicleType | null;
          p_veiculo_marca: string | null;
          p_veiculo_modelo: string | null;
          p_veiculo_ano_modelo: number | null;
          p_uf_circulacao: string;
        };
        Returns: Array<{
          negociacao_id: string;
          cliente_id: string;
          veiculo_id: string;
        }>;
      };

      create_negotiation_with_fipe: {
        Args: {
          p_existing_cliente_id: string | null;
          p_cliente_nome: string | null;
          p_cliente_celular: string | null;
          p_cliente_email: string | null;
          p_existing_veiculo_id: string | null;
          p_veiculo_placa: string | null;
          p_veiculo_tipo: VehicleType | null;
          p_veiculo_marca: string | null;
          p_veiculo_modelo: string | null;
          p_veiculo_ano_modelo: number | null;
          p_uf_circulacao: string;
          p_fipe_valor_centavos: number;
          p_fipe_codigo: string | null;
          p_fipe_referencia_codigo: string | null;
          p_fipe_referencia_mes: string | null;
          p_fipe_provedor: FipeProvider;
          p_fipe_origem: FipeOrigin;
        };
        Returns: Array<{
          negociacao_id: string;
          cliente_id: string;
          veiculo_id: string;
        }>;
      };

      save_quote_and_proposal: {
        Args: {
          p_negociacao_id: string;
          p_data_cotacao: string;
          p_resultado_status: string;
          p_motivo_fora_tabela: string | null;
          p_valor_fipe_centavos: number;
          p_fipe_codigo: string | null;
          p_fipe_referencia_codigo: string | null;
          p_fipe_referencia_mes: string | null;
          p_fipe_provedor: string | null;
          p_fipe_origem: string | null;
          p_snapshot: Json;
          p_public_snapshot: Json;
          p_token_hash: string;
          p_valida_ate: string;
          p_idempotency_key: string;
        };
        Returns: Array<{
          quote_id: string;
          quote_number: number;
          proposal_id: string | null;
          negotiation_stage: string;
        }>;
      };

      open_public_proposal: {
        Args: {
          p_token: string;
        };
        Returns: Json;
      };

      update_negotiation_stage: {
        Args: {
          p_negociacao_id: string;
          p_nova_etapa: string;
          p_motivo?: string | null;
          p_observacao?: string | null;
        };
        Returns: Array<{
          negociacao_id: string;
          etapa_anterior: string;
          nova_etapa: string;
        }>;
      };
    };

    Enums: {
      profile_role: ProfileRole;
      vehicle_type: VehicleType;
    };

    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
