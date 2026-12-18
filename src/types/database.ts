
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "graphql_public": {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      "graphql":
      {
        Args: { "extensions"?: Json, "operationName"?: string, "query"?: string, "variables"?: Json }; Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }, "public": {
    Tables: {
      "adicionais": {
        Row: {
          "created_at": string, "id": string, "nome": string, "preco_centavos": number, "updated_at": string
        }
        ComputedFields: never
        Insert: {
          "created_at"?: string, "id": string, "nome": string, "preco_centavos": number, "updated_at"?: string
        }
        Update: {
          "created_at"?: string, "id"?: string, "nome"?: string, "preco_centavos"?: number, "updated_at"?: string
        }
        Relationships: [

        ]
      }, "adicional_conflitos": {
        Row: {
          "adicional_id": string, "conflita_com_id": string
        }
        ComputedFields: never
        Insert: {
          "adicional_id": string, "conflita_com_id": string
        }
        Update: {
          "adicional_id"?: string, "conflita_com_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "adicional_conflitos_adicional_id_fkey"
            columns: ["adicional_id"]
            isOneToOne: false
            referencedRelation: "adicionais"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "adicional_conflitos_conflita_com_id_fkey"
            columns: ["conflita_com_id"]
            isOneToOne: false
            referencedRelation: "adicionais"
            referencedColumns: ["id"]
          }
        ]
      }, "base_regionais": {
        Row: {
          "base_id": string, "regional_id": string
        }
        ComputedFields: never
        Insert: {
          "base_id": string, "regional_id": string
        }
        Update: {
          "base_id"?: string, "regional_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "base_regionais_base_id_fkey"
            columns: ["base_id"]
            isOneToOne: false
            referencedRelation: "bases"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "base_regionais_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          }
        ]
      }, "bases": {
        Row: {
          "created_at": string, "id": string, "nome": string, "publico": string, "updated_at": string
        }
        ComputedFields: never
        Insert: {
          "created_at"?: string, "id": string, "nome": string, "publico": string, "updated_at"?: string
        }
        Update: {
          "created_at"?: string, "id"?: string, "nome"?: string, "publico"?: string, "updated_at"?: string
        }
        Relationships: [

        ]
      }, "categorias": {
        Row: {
          "created_at": string, "desempate": number, "id": string, "nome": string, "tipo_veiculo": Database["public"]['Enums']["vehicle_type"], "updated_at": string
        }
        ComputedFields: never
        Insert: {
          "created_at"?: string, "desempate": number, "id": string, "nome": string, "tipo_veiculo": Database["public"]['Enums']["vehicle_type"], "updated_at"?: string
        }
        Update: {
          "created_at"?: string, "desempate"?: number, "id"?: string, "nome"?: string, "tipo_veiculo"?: Database["public"]['Enums']["vehicle_type"], "updated_at"?: string
        }
        Relationships: [

        ]
      }, "clientes": {
        Row: {
          "celular": string, "created_at": string, "email": string | null, "id": string, "nome": string, "owner_id": string, "updated_at": string
        }
        ComputedFields: never
        Insert: {
          "celular": string, "created_at"?: string, "email"?: string | null, "id"?: string, "nome": string, "owner_id": string, "updated_at"?: string
        }
        Update: {
          "celular"?: string, "created_at"?: string, "email"?: string | null, "id"?: string, "nome"?: string, "owner_id"?: string, "updated_at"?: string
        }
        Relationships: [
          {
            foreignKeyName: "clientes_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }, "cotacoes": {
        Row: {
          "created_at": string, "data_cotacao": string, "fipe_codigo": string | null, "fipe_origem": string, "fipe_provedor": string | null, "fipe_referencia_codigo": string | null, "fipe_referencia_mes": string | null, "id": string, "idempotency_key": string | null, "motivo_fora_tabela": string | null, "negociacao_id": string, "numero": number, "owner_id": string, "responsavel_id": string, "resultado_status": string, "snapshot": NonNullable<Json>, "valor_fipe_centavos": number
        }
        ComputedFields: never
        Insert: {
          "created_at"?: string, "data_cotacao": string, "fipe_codigo"?: string | null, "fipe_origem": string, "fipe_provedor"?: string | null, "fipe_referencia_codigo"?: string | null, "fipe_referencia_mes"?: string | null, "id"?: string, "idempotency_key"?: string | null, "motivo_fora_tabela"?: string | null, "negociacao_id": string, "numero"?: never, "owner_id": string, "responsavel_id": string, "resultado_status": string, "snapshot": NonNullable<Json>, "valor_fipe_centavos": number
        }
        Update: {
          "created_at"?: string, "data_cotacao"?: string, "fipe_codigo"?: string | null, "fipe_origem"?: string, "fipe_provedor"?: string | null, "fipe_referencia_codigo"?: string | null, "fipe_referencia_mes"?: string | null, "id"?: string, "idempotency_key"?: string | null, "motivo_fora_tabela"?: string | null, "negociacao_id"?: string, "numero"?: never, "owner_id"?: string, "responsavel_id"?: string, "resultado_status"?: string, "snapshot"?: NonNullable<Json>, "valor_fipe_centavos"?: number
        }
        Relationships: [
          {
            foreignKeyName: "cotacoes_negociacao_id_fkey"
            columns: ["negociacao_id"]
            isOneToOne: false
            referencedRelation: "negociacoes"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "cotacoes_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "cotacoes_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }, "dados_comerciais_metadata": {
        Row: {
          "id": number, "moeda_descricao": string, "notas": NonNullable<Json>, "source_sha256": string, "updated_at": string, "versao": string
        }
        ComputedFields: never
        Insert: {
          "id"?: number, "moeda_descricao": string, "notas": NonNullable<Json>, "source_sha256": string, "updated_at"?: string, "versao": string
        }
        Update: {
          "id"?: number, "moeda_descricao"?: string, "notas"?: NonNullable<Json>, "source_sha256"?: string, "updated_at"?: string, "versao"?: string
        }
        Relationships: [

        ]
      }, "faixa_mensalidades": {
        Row: {
          "categoria_id": string, "fipe_de_centavos": number, "mensalidade_centavos": number, "plano_id": string, "tabela_id": string
        }
        ComputedFields: never
        Insert: {
          "categoria_id": string, "fipe_de_centavos": number, "mensalidade_centavos": number, "plano_id": string, "tabela_id": string
        }
        Update: {
          "categoria_id"?: string, "fipe_de_centavos"?: number, "mensalidade_centavos"?: number, "plano_id"?: string, "tabela_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "faixa_mensalidades_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "faixa_mensalidades_tabela_id_categoria_id_fipe_de_centavos_fkey"
            columns: ["tabela_id", "categoria_id", "fipe_de_centavos"]
            isOneToOne: false
            referencedRelation: "faixas_preco"
            referencedColumns: ["tabela_id", "categoria_id", "fipe_de_centavos"]
          }
        ]
      }, "faixas_preco": {
        Row: {
          "adesao_centavos": number | null, "categoria_id": string, "cobra_rastreador": boolean, "fipe_ate_centavos": number, "fipe_de_centavos": number, "ordem": number, "participacao_bps": number | null, "participacao_centavos": number | null, "participacao_tipo": string, "tabela_id": string
        }
        ComputedFields: never
        Insert: {
          "adesao_centavos"?: number | null, "categoria_id": string, "cobra_rastreador": boolean, "fipe_ate_centavos": number, "fipe_de_centavos": number, "ordem": number, "participacao_bps"?: number | null, "participacao_centavos"?: number | null, "participacao_tipo": string, "tabela_id": string
        }
        Update: {
          "adesao_centavos"?: number | null, "categoria_id"?: string, "cobra_rastreador"?: boolean, "fipe_ate_centavos"?: number, "fipe_de_centavos"?: number, "ordem"?: number, "participacao_bps"?: number | null, "participacao_centavos"?: number | null, "participacao_tipo"?: string, "tabela_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "faixas_preco_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "faixas_preco_tabela_id_fkey"
            columns: ["tabela_id"]
            isOneToOne: false
            referencedRelation: "tabelas_preco"
            referencedColumns: ["id"]
          }
        ]
      }, "importacoes_comerciais": {
        Row: {
          "created_at": string, "executado_por": string | null, "id": number, "relatorio": NonNullable<Json>, "source_sha256": string
        }
        ComputedFields: never
        Insert: {
          "created_at"?: string, "executado_por"?: string | null, "id"?: never, "relatorio": NonNullable<Json>, "source_sha256": string
        }
        Update: {
          "created_at"?: string, "executado_por"?: string | null, "id"?: never, "relatorio"?: NonNullable<Json>, "source_sha256"?: string
        }
        Relationships: [

        ]
      }, "lista_veiculo_familias": {
        Row: {
          "categoria_id": string, "familia": string, "lista_id": string, "ordem": number, "ordem_marca": number
        }
        ComputedFields: never
        Insert: {
          "categoria_id": string, "familia": string, "lista_id": string, "ordem": number, "ordem_marca": number
        }
        Update: {
          "categoria_id"?: string, "familia"?: string, "lista_id"?: string, "ordem"?: number, "ordem_marca"?: number
        }
        Relationships: [
          {
            foreignKeyName: "lista_veiculo_familias_lista_id_categoria_id_ordem_marca_fkey"
            columns: ["lista_id", "categoria_id", "ordem_marca"]
            isOneToOne: false
            referencedRelation: "lista_veiculo_marcas"
            referencedColumns: ["lista_id", "categoria_id", "ordem"]
          }
        ]
      }, "lista_veiculo_marcas": {
        Row: {
          "ano_minimo": number | null, "categoria_id": string, "lista_id": string, "marca": string, "ordem": number
        }
        ComputedFields: never
        Insert: {
          "ano_minimo"?: number | null, "categoria_id": string, "lista_id": string, "marca": string, "ordem": number
        }
        Update: {
          "ano_minimo"?: number | null, "categoria_id"?: string, "lista_id"?: string, "marca"?: string, "ordem"?: number
        }
        Relationships: [
          {
            foreignKeyName: "lista_veiculo_marcas_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "lista_veiculo_marcas_lista_id_fkey"
            columns: ["lista_id"]
            isOneToOne: false
            referencedRelation: "listas_veiculos"
            referencedColumns: ["id"]
          }
        ]
      }, "lista_veiculo_versoes": {
        Row: {
          "categoria_id": string, "lista_id": string, "ordem": number, "ordem_marca": number, "versao": string
        }
        ComputedFields: never
        Insert: {
          "categoria_id": string, "lista_id": string, "ordem": number, "ordem_marca": number, "versao": string
        }
        Update: {
          "categoria_id"?: string, "lista_id"?: string, "ordem"?: number, "ordem_marca"?: number, "versao"?: string
        }
        Relationships: [
          {
            foreignKeyName: "lista_veiculo_versoes_lista_id_categoria_id_ordem_marca_fkey"
            columns: ["lista_id", "categoria_id", "ordem_marca"]
            isOneToOne: false
            referencedRelation: "lista_veiculo_marcas"
            referencedColumns: ["lista_id", "categoria_id", "ordem"]
          }
        ]
      }, "listas_veiculos": {
        Row: {
          "created_at": string, "id": string, "updated_at": string
        }
        ComputedFields: never
        Insert: {
          "created_at"?: string, "id": string, "updated_at"?: string
        }
        Update: {
          "created_at"?: string, "id"?: string, "updated_at"?: string
        }
        Relationships: [

        ]
      }, "negociacao_historico": {
        Row: {
          "criado_em": string, "etapa_anterior": string, "id": string, "motivo": string | null, "negociacao_id": string, "nova_etapa": string, "observacao": string | null, "usuario_id": string
        }
        ComputedFields: never
        Insert: {
          "criado_em"?: string, "etapa_anterior": string, "id"?: string, "motivo"?: string | null, "negociacao_id": string, "nova_etapa": string, "observacao"?: string | null, "usuario_id": string
        }
        Update: {
          "criado_em"?: string, "etapa_anterior"?: string, "id"?: string, "motivo"?: string | null, "negociacao_id"?: string, "nova_etapa"?: string, "observacao"?: string | null, "usuario_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "negociacao_historico_negociacao_id_fkey"
            columns: ["negociacao_id"]
            isOneToOne: false
            referencedRelation: "negociacoes"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "negociacao_historico_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }, "negociacoes": {
        Row: {
          "base_id": string, "cliente_id": string, "created_at": string, "etapa": string, "fipe_codigo": string | null, "fipe_origem": string | null, "fipe_provedor": string | null, "fipe_referencia_codigo": string | null, "fipe_referencia_mes": string | null, "id": string, "owner_id": string, "uf_circulacao": string, "updated_at": string, "valor_fipe_centavos": number | null, "veiculo_id": string
        }
        ComputedFields: never
        Insert: {
          "base_id": string, "cliente_id": string, "created_at"?: string, "etapa": string, "fipe_codigo"?: string | null, "fipe_origem"?: string | null, "fipe_provedor"?: string | null, "fipe_referencia_codigo"?: string | null, "fipe_referencia_mes"?: string | null, "id"?: string, "owner_id": string, "uf_circulacao": string, "updated_at"?: string, "valor_fipe_centavos"?: number | null, "veiculo_id": string
        }
        Update: {
          "base_id"?: string, "cliente_id"?: string, "created_at"?: string, "etapa"?: string, "fipe_codigo"?: string | null, "fipe_origem"?: string | null, "fipe_provedor"?: string | null, "fipe_referencia_codigo"?: string | null, "fipe_referencia_mes"?: string | null, "id"?: string, "owner_id"?: string, "uf_circulacao"?: string, "updated_at"?: string, "valor_fipe_centavos"?: number | null, "veiculo_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "negociacoes_base_id_fkey"
            columns: ["base_id"]
            isOneToOne: false
            referencedRelation: "bases"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "negociacoes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "negociacoes_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "negociacoes_uf_circulacao_fkey"
            columns: ["uf_circulacao"]
            isOneToOne: false
            referencedRelation: "regional_ufs"
            referencedColumns: ["uf"]
          }, {
            foreignKeyName: "negociacoes_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "veiculos"
            referencedColumns: ["id"]
          }
        ]
      }, "plano_regionais": {
        Row: {
          "plano_id": string, "regional_id": string
        }
        ComputedFields: never
        Insert: {
          "plano_id": string, "regional_id": string
        }
        Update: {
          "plano_id"?: string, "regional_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "plano_regionais_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "plano_regionais_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          }
        ]
      }, "plano_regional_adicionais": {
        Row: {
          "adicional_id": string, "ordem": number, "plano_id": string, "preco_centavos": number, "regional_id": string
        }
        ComputedFields: never
        Insert: {
          "adicional_id": string, "ordem": number, "plano_id": string, "preco_centavos": number, "regional_id": string
        }
        Update: {
          "adicional_id"?: string, "ordem"?: number, "plano_id"?: string, "preco_centavos"?: number, "regional_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "plano_regional_adicionais_adicional_id_fkey"
            columns: ["adicional_id"]
            isOneToOne: false
            referencedRelation: "adicionais"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "plano_regional_adicionais_plano_id_regional_id_fkey"
            columns: ["plano_id", "regional_id"]
            isOneToOne: false
            referencedRelation: "plano_regionais"
            referencedColumns: ["plano_id", "regional_id"]
          }
        ]
      }, "plano_regional_servicos": {
        Row: {
          "detalhe": string | null, "ordem": number, "plano_id": string, "regional_id": string, "servico_id": string
        }
        ComputedFields: never
        Insert: {
          "detalhe"?: string | null, "ordem": number, "plano_id": string, "regional_id": string, "servico_id": string
        }
        Update: {
          "detalhe"?: string | null, "ordem"?: number, "plano_id"?: string, "regional_id"?: string, "servico_id"?: string
        }
        Relationships: [
          {
            foreignKeyName: "plano_regional_servicos_plano_id_regional_id_fkey"
            columns: ["plano_id", "regional_id"]
            isOneToOne: false
            referencedRelation: "plano_regionais"
            referencedColumns: ["plano_id", "regional_id"]
          }, {
            foreignKeyName: "plano_regional_servicos_servico_id_fkey"
            columns: ["servico_id"]
            isOneToOne: false
            referencedRelation: "servicos"
            referencedColumns: ["id"]
          }
        ]
      }, "planos": {
        Row: {
          "created_at": string, "descricao": string, "id": string, "nome": string, "ordem": number, "tipo_veiculo": Database["public"]['Enums']["vehicle_type"], "updated_at": string
        }
        ComputedFields: never
        Insert: {
          "created_at"?: string, "descricao": string, "id": string, "nome": string, "ordem": number, "tipo_veiculo": Database["public"]['Enums']["vehicle_type"], "updated_at"?: string
        }
        Update: {
          "created_at"?: string, "descricao"?: string, "id"?: string, "nome"?: string, "ordem"?: number, "tipo_veiculo"?: Database["public"]['Enums']["vehicle_type"], "updated_at"?: string
        }
        Relationships: [

        ]
      }, "profiles": {
        Row: {
          "base_id": string | null, "created_at": string, "id": string, "nome": string, "role": Database["public"]['Enums']["profile_role"], "updated_at": string, "whatsapp": string | null
        }
        ComputedFields: never
        Insert: {
          "base_id"?: string | null, "created_at"?: string, "id": string, "nome": string, "role"?: Database["public"]['Enums']["profile_role"], "updated_at"?: string, "whatsapp"?: string | null
        }
        Update: {
          "base_id"?: string | null, "created_at"?: string, "id"?: string, "nome"?: string, "role"?: Database["public"]['Enums']["profile_role"], "updated_at"?: string, "whatsapp"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_base_id_fkey"
            columns: ["base_id"]
            isOneToOne: false
            referencedRelation: "bases"
            referencedColumns: ["id"]
          }
        ]
      }, "propostas": {
        Row: {
          "cotacao_id": string, "created_at": string, "id": string, "owner_id": string, "public_snapshot": NonNullable<Json>, "revoked_at": string | null, "token_hash": string, "valida_ate": string
        }
        ComputedFields: never
        Insert: {
          "cotacao_id": string, "created_at"?: string, "id"?: string, "owner_id": string, "public_snapshot": NonNullable<Json>, "revoked_at"?: string | null, "token_hash": string, "valida_ate": string
        }
        Update: {
          "cotacao_id"?: string, "created_at"?: string, "id"?: string, "owner_id"?: string, "public_snapshot"?: NonNullable<Json>, "revoked_at"?: string | null, "token_hash"?: string, "valida_ate"?: string
        }
        Relationships: [
          {
            foreignKeyName: "propostas_cotacao_id_fkey"
            columns: ["cotacao_id"]
            isOneToOne: true
            referencedRelation: "cotacoes"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "propostas_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }, "regionais": {
        Row: {
          "created_at": string, "id": string, "nome": string, "updated_at": string
        }
        ComputedFields: never
        Insert: {
          "created_at"?: string, "id": string, "nome": string, "updated_at"?: string
        }
        Update: {
          "created_at"?: string, "id"?: string, "nome"?: string, "updated_at"?: string
        }
        Relationships: [

        ]
      }, "regional_ufs": {
        Row: {
          "regional_id": string, "uf": string
        }
        ComputedFields: never
        Insert: {
          "regional_id": string, "uf": string
        }
        Update: {
          "regional_id"?: string, "uf"?: string
        }
        Relationships: [
          {
            foreignKeyName: "regional_ufs_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          }
        ]
      }, "servicos": {
        Row: {
          "created_at": string, "descricao": string | null, "id": string, "nome": string, "tipo": string, "updated_at": string
        }
        ComputedFields: never
        Insert: {
          "created_at"?: string, "descricao"?: string | null, "id": string, "nome": string, "tipo": string, "updated_at"?: string
        }
        Update: {
          "created_at"?: string, "descricao"?: string | null, "id"?: string, "nome"?: string, "tipo"?: string, "updated_at"?: string
        }
        Relationships: [

        ]
      }, "tabela_tetos": {
        Row: {
          "categoria_id": string, "tabela_id": string, "teto_centavos": number
        }
        ComputedFields: never
        Insert: {
          "categoria_id": string, "tabela_id": string, "teto_centavos": number
        }
        Update: {
          "categoria_id"?: string, "tabela_id"?: string, "teto_centavos"?: number
        }
        Relationships: [
          {
            foreignKeyName: "tabela_tetos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "tabela_tetos_tabela_id_fkey"
            columns: ["tabela_id"]
            isOneToOne: false
            referencedRelation: "tabelas_preco"
            referencedColumns: ["id"]
          }
        ]
      }, "tabelas_preco": {
        Row: {
          "adesao_padrao_centavos": number, "created_at": string, "id": string, "lista_id": string, "nome": string, "regional_id": string, "updated_at": string, "vigente_ate": string | null, "vigente_de": string
        }
        ComputedFields: never
        Insert: {
          "adesao_padrao_centavos": number, "created_at"?: string, "id": string, "lista_id": string, "nome": string, "regional_id": string, "updated_at"?: string, "vigente_ate"?: string | null, "vigente_de": string
        }
        Update: {
          "adesao_padrao_centavos"?: number, "created_at"?: string, "id"?: string, "lista_id"?: string, "nome"?: string, "regional_id"?: string, "updated_at"?: string, "vigente_ate"?: string | null, "vigente_de"?: string
        }
        Relationships: [
          {
            foreignKeyName: "tabelas_preco_lista_id_fkey"
            columns: ["lista_id"]
            isOneToOne: false
            referencedRelation: "listas_veiculos"
            referencedColumns: ["id"]
          }, {
            foreignKeyName: "tabelas_preco_regional_id_fkey"
            columns: ["regional_id"]
            isOneToOne: false
            referencedRelation: "regionais"
            referencedColumns: ["id"]
          }
        ]
      }, "veiculos": {
        Row: {
          "ano_modelo": number | null, "created_at": string, "id": string, "marca": string, "modelo": string, "owner_id": string, "placa": string | null, "tipo": Database["public"]['Enums']["vehicle_type"], "updated_at": string
        }
        ComputedFields: never
        Insert: {
          "ano_modelo"?: number | null, "created_at"?: string, "id"?: string, "marca": string, "modelo": string, "owner_id": string, "placa"?: string | null, "tipo": Database["public"]['Enums']["vehicle_type"], "updated_at"?: string
        }
        Update: {
          "ano_modelo"?: number | null, "created_at"?: string, "id"?: string, "marca"?: string, "modelo"?: string, "owner_id"?: string, "placa"?: string | null, "tipo"?: Database["public"]['Enums']["vehicle_type"], "updated_at"?: string
        }
        Relationships: [
          {
            foreignKeyName: "veiculos_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      list_all_users: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          nome: string;
          role: Database["public"]["Enums"]["profile_role"];
          whatsapp: string | null;
          base_id: string | null;
          created_at: string;
          updated_at: string;
        }[];
      };
      admin_create_user_secure: {
        Args: {
          p_email: string;
          p_password: string;
          p_nome: string;
          p_role: Database["public"]["Enums"]["profile_role"];
          p_base_id?: string | null;
          p_whatsapp?: string | null;
        };
        Returns: string;
      };
      admin_update_user: {
        Args: {
          p_target_user_id: string;
          p_nome?: string | null;
          p_whatsapp?: string | null;
          p_role?: Database["public"]["Enums"]["profile_role"] | null;
        };
        Returns: boolean;
      };
      admin_delete_user: {
        Args: { p_target_user_id: string };
        Returns: boolean;
      };

      "admin_set_profile_base":
      {
        Args: { "p_base_id": string, "p_profile_id": string }; Returns: undefined
      },

      "create_negotiation":
      {
        Args: { "p_cliente_celular": string, "p_cliente_email": string, "p_cliente_nome": string, "p_existing_cliente_id": string, "p_existing_veiculo_id": string, "p_uf_circulacao": string, "p_veiculo_ano_modelo": number, "p_veiculo_marca": string, "p_veiculo_modelo": string, "p_veiculo_placa": string, "p_veiculo_tipo": Database["public"]['Enums']["vehicle_type"] }; Returns: {
          "cliente_id": string, "negociacao_id": string, "veiculo_id": string
        }[]
      },
      "create_negotiation_with_fipe":
      {
        Args: { "p_cliente_celular": string, "p_cliente_email": string, "p_cliente_nome": string, "p_existing_cliente_id": string, "p_existing_veiculo_id": string, "p_fipe_codigo": string, "p_fipe_origem": string, "p_fipe_provedor": string, "p_fipe_referencia_codigo": string, "p_fipe_referencia_mes": string, "p_fipe_valor_centavos": number, "p_uf_circulacao": string, "p_veiculo_ano_modelo": number, "p_veiculo_marca": string, "p_veiculo_modelo": string, "p_veiculo_placa": string, "p_veiculo_tipo": Database["public"]['Enums']["vehicle_type"] }; Returns: {
          "cliente_id": string, "negociacao_id": string, "veiculo_id": string
        }[]
      },
      "import_commercial_data":
      {
        Args: { "p_payload": Json, "p_source_sha256": string }; Returns: Json
      },
      "is_administrador":
      {
        Args: Record<PropertyKey, never>; Returns: boolean
      },

      "open_public_proposal":
      {
        Args: { "p_token": string }; Returns: Json
      },
      "save_quote_and_proposal":
      {
        Args: { "p_data_cotacao": string, "p_fipe_codigo": string, "p_fipe_origem": string, "p_fipe_provedor": string, "p_fipe_referencia_codigo": string, "p_fipe_referencia_mes": string, "p_idempotency_key": string, "p_motivo_fora_tabela": string, "p_negociacao_id": string, "p_public_snapshot": Json, "p_resultado_status": string, "p_snapshot": Json, "p_token_hash": string, "p_valida_ate": string, "p_valor_fipe_centavos": number }; Returns: {
          "negotiation_stage": string, "proposal_id": string, "quote_id": string, "quote_number": number
        }[]
      },
      "update_negotiation_stage":
      {
        Args: { "p_motivo"?: string, "p_negociacao_id": string, "p_nova_etapa": string, "p_observacao"?: string }; Returns: {
          "etapa_anterior": string, "negociacao_id": string, "nova_etapa": string
        }[]
      }
    }
    Enums: {
      "profile_role": "vendedor" | "administrador", "vehicle_type": "carro" | "moto" | "caminhao"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
  | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
  : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
  ? R
  : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
    Row: infer R
  }
  ? R
  : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
  | keyof DefaultSchema["Tables"]
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Insert: infer I
  }
  ? I
  : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Insert: infer I
  }
  ? I
  : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
  | keyof DefaultSchema["Tables"]
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Update: infer U
  }
  ? U
  : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Update: infer U
  }
  ? U
  : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
  | keyof DefaultSchema["Enums"]
  | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
  : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
  | keyof DefaultSchema["CompositeTypes"]
  | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
  : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
    Enums: {

    }
  }, "public": {
    Enums: {
      "profile_role": ["vendedor", "administrador"], "vehicle_type": ["carro", "moto", "caminhao"]
    }
  }
} as const
