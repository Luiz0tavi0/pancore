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
          valor_fipe_centavos: number;
          created_at: string;
        },
        {
          id?: string;
          negociacao_id: string;
          owner_id: string;
          responsavel_id: string;
          data_cotacao: string;
          resultado_status: "ok" | "fora_da_tabela";
          valor_fipe_centavos: number;
          created_at?: string;
        },
        never
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      admin_set_profile_base: {
        Args: { p_profile_id: string; p_base_id: string | null };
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
    };
    Enums: {
      profile_role: ProfileRole;
      vehicle_type: VehicleType;
    };
    CompositeTypes: { [_ in never]: never };
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
