
-- ============================================================
-- Pancore - Motor de Cotações
-- Migration: salvamento transacional de cotação e proposta
-- Arquivo: 20261219000002_save_quote_and_proposal_rpc.sql
-- ============================================================
--
-- Funcionalidades:
-- 1. Adiciona chave de idempotência às cotações.
-- 2. Cria índice único por negociação e chave.
-- 3. Remove a assinatura antiga da RPC.
-- 4. Valida autenticação e propriedade da negociação.
-- 5. Bloqueia a negociação durante o salvamento.
-- 6. Insere cotação e proposta na mesma transação.
-- 7. Avança novo_lead para cotacao.
-- 8. Registra o histórico usando update_negotiation_stage.
-- 9. Evita duplicidade em retries.
--
-- IMPORTANTE:
-- A migration pressupõe que já existem:
-- - public.negociacoes
-- - public.cotacoes
-- - public.propostas
-- - public.is_administrador()
-- - public.update_negotiation_stage(uuid, text, text, text)
-- - trigger de imutabilidade de cotacoes
--
-- ============================================================


-- ============================================================
-- 1. ADICIONAR CHAVE DE IDEMPOTÊNCIA
-- ============================================================

ALTER TABLE public.cotacoes
ADD COLUMN IF NOT EXISTS idempotency_key uuid;


-- ============================================================
-- 2. ÍNDICE ÚNICO DE IDEMPOTÊNCIA
-- ============================================================

DROP INDEX IF EXISTS public.cotacoes_idempotency_key_unique;

CREATE UNIQUE INDEX cotacoes_idempotency_key_unique
ON public.cotacoes (
    negociacao_id,
    idempotency_key
)
WHERE idempotency_key IS NOT NULL;


-- ============================================================
-- 3. REMOVER RPC ANTIGA
-- ============================================================
--
-- Assinatura antiga:
--
-- save_quote_and_proposal(
--     uuid,
--     uuid,
--     date,
--     text,
--     bigint,
--     text,
--     text,
--     text,
--     text,
--     text,
--     jsonb,
--     jsonb,
--     bytea,
--     date
-- )
--
-- O segundo parâmetro da versão antiga era p_owner_id.
-- ============================================================

DROP FUNCTION IF EXISTS public.save_quote_and_proposal(
    uuid,
    uuid,
    date,
    text,
    bigint,
    text,
    text,
    text,
    text,
    text,
    jsonb,
    jsonb,
    bytea,
    date
);


-- ============================================================
-- 4. CRIAR RPC TRANSACIONAL
-- ============================================================

CREATE OR REPLACE FUNCTION public.save_quote_and_proposal(
    p_negociacao_id uuid,
    p_data_cotacao date,
    p_resultado_status text,
    p_motivo_fora_tabela text,
    p_valor_fipe_centavos bigint,
    p_fipe_codigo text,
    p_fipe_referencia_codigo text,
    p_fipe_referencia_mes text,
    p_fipe_provedor text,
    p_fipe_origem text,
    p_snapshot jsonb,
    p_public_snapshot jsonb,
    p_token_hash bytea,
    p_valida_ate date,
    p_idempotency_key uuid
)
RETURNS TABLE (
    quote_id uuid,
    quote_number bigint,
    proposal_id uuid,
    negotiation_stage text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$

DECLARE
    v_user_id uuid;
    v_owner_id uuid;
    v_negotiation_stage text;
    v_is_admin boolean;

    v_quote_id uuid;
    v_quote_number bigint;
    v_proposal_id uuid;

    v_existing_quote_id uuid;
    v_existing_quote_number bigint;
    v_existing_proposal_id uuid;

BEGIN

    -- ========================================================
    -- 4.1. AUTENTICAÇÃO
    -- ========================================================

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado.'
            USING ERRCODE = '42501';
    END IF;


    -- ========================================================
    -- 4.2. VALIDAR CHAVE DE IDEMPOTÊNCIA
    -- ========================================================

    IF p_idempotency_key IS NULL THEN
        RAISE EXCEPTION 'Chave de idempotência obrigatória.'
            USING ERRCODE = '22023';
    END IF;


    -- ========================================================
    -- 4.3. VALIDAR IDENTIFICADOR DA NEGOCIAÇÃO
    -- ========================================================

    IF p_negociacao_id IS NULL THEN
        RAISE EXCEPTION 'Negociação obrigatória.'
            USING ERRCODE = '22023';
    END IF;


    -- ========================================================
    -- 4.4. VALIDAR DATA DA COTAÇÃO
    -- ========================================================

    IF p_data_cotacao IS NULL THEN
        RAISE EXCEPTION 'Data da cotação obrigatória.'
            USING ERRCODE = '22023';
    END IF;


    -- ========================================================
    -- 4.5. VALIDAR STATUS
    -- ========================================================

    IF p_resultado_status IS NULL
       OR p_resultado_status NOT IN (
           'ok',
           'fora_da_tabela'
       ) THEN

        RAISE EXCEPTION 'Status de cotação inválido.'
            USING ERRCODE = '22023';

    END IF;


    -- ========================================================
    -- 4.6. VALIDAR MOTIVO FORA DA TABELA
    -- ========================================================

    IF p_resultado_status = 'ok'
       AND p_motivo_fora_tabela IS NOT NULL THEN

        RAISE EXCEPTION
            'Cotação válida não pode possuir motivo fora da tabela.'
            USING ERRCODE = '22023';

    END IF;


    IF p_resultado_status = 'fora_da_tabela'
       AND (
           p_motivo_fora_tabela IS NULL
           OR p_motivo_fora_tabela NOT IN (
               'nao_coberto',
               'ano_nao_coberto',
               'sem_faixa',
               'acima_do_teto'
           )
       ) THEN

        RAISE EXCEPTION 'Motivo fora da tabela inválido.'
            USING ERRCODE = '22023';

    END IF;


    -- ========================================================
    -- 4.7. VALIDAR VALOR FIPE
    -- ========================================================

    IF p_valor_fipe_centavos IS NULL
       OR p_valor_fipe_centavos < 0 THEN

        RAISE EXCEPTION 'Valor FIPE inválido.'
            USING ERRCODE = '22023';

    END IF;


    -- ========================================================
    -- 4.8. VALIDAR SNAPSHOT INTERNO
    -- ========================================================

    IF p_snapshot IS NULL
       OR jsonb_typeof(p_snapshot) <> 'object' THEN

        RAISE EXCEPTION 'Snapshot interno inválido.'
            USING ERRCODE = '22023';

    END IF;


    -- ========================================================
    -- 4.9. VALIDAR SNAPSHOT PÚBLICO
    -- ========================================================

    IF p_public_snapshot IS NULL
       OR jsonb_typeof(p_public_snapshot) <> 'object' THEN

        RAISE EXCEPTION 'Snapshot público inválido.'
            USING ERRCODE = '22023';

    END IF;


    -- ========================================================
    -- 4.10. VALIDAR HASH DO TOKEN
    -- ========================================================

    IF p_token_hash IS NULL
       OR octet_length(p_token_hash) <> 32 THEN

        RAISE EXCEPTION 'Hash do token inválido.'
            USING ERRCODE = '22023';

    END IF;


    -- ========================================================
    -- 4.11. VALIDAR VALIDADE DA PROPOSTA
    -- ========================================================

    IF p_valida_ate IS NULL
       OR p_valida_ate < p_data_cotacao THEN

        RAISE EXCEPTION 'Validade da proposta inválida.'
            USING ERRCODE = '22023';

    END IF;


    -- ========================================================
    -- 4.12. BLOQUEAR NEGOCIAÇÃO
    -- ========================================================
    --
    -- O FOR UPDATE bloqueia a linha da negociação durante
    -- a transação.
    --
    -- Isso impede que duas requisições concorrentes processem
    -- simultaneamente o mesmo registro.
    -- ========================================================

    SELECT
        n.owner_id,
        n.etapa
    INTO
        v_owner_id,
        v_negotiation_stage
    FROM public.negociacoes AS n
    WHERE n.id = p_negociacao_id
    FOR UPDATE;


    IF NOT FOUND THEN
        RAISE EXCEPTION 'Negociação não encontrada.'
            USING ERRCODE = 'P0002';
    END IF;


    -- ========================================================
    -- 4.13. VALIDAR PROPRIEDADE E ADMINISTRADOR
    -- ========================================================

    v_is_admin := public.is_administrador();

    IF v_owner_id <> v_user_id
       AND NOT v_is_admin THEN

        RAISE EXCEPTION
            'Você não possui permissão para salvar esta cotação.'
            USING ERRCODE = '42501';

    END IF;


    -- ========================================================
    -- 4.14. VERIFICAR IDEMPOTÊNCIA
    -- ========================================================
    --
    -- Se a chave já foi utilizada nesta negociação e existe
    -- uma proposta vinculada, devolve os registros existentes.
    --
    -- Não cria uma segunda cotação.
    -- ========================================================

    SELECT
        c.id,
        c.numero,
        p.id
    INTO
        v_existing_quote_id,
        v_existing_quote_number,
        v_existing_proposal_id
    FROM public.cotacoes AS c
    INNER JOIN public.propostas AS p
        ON p.cotacao_id = c.id
    WHERE c.negociacao_id = p_negociacao_id
      AND c.idempotency_key = p_idempotency_key
    LIMIT 1;


    IF FOUND THEN

        RETURN QUERY
        SELECT
            v_existing_quote_id,
            v_existing_quote_number,
            v_existing_proposal_id,
            v_negotiation_stage;

        RETURN;

    END IF;


    -- ========================================================
    -- 4.15. VALIDAR ETAPA DA NEGOCIAÇÃO
    -- ========================================================
    --
    -- Permitidas:
    -- - novo_lead
    -- - cotacao
    -- - em_negociacao
    --
    -- Não permite salvar em:
    -- - venda
    -- - perdida
    -- ========================================================

    IF v_negotiation_stage NOT IN (
        'novo_lead',
        'cotacao',
        'em_negociacao'
    ) THEN

        RAISE EXCEPTION
            'Não é permitido cotar uma negociação na etapa atual.'
            USING ERRCODE = '22023';

    END IF;


    -- ========================================================
    -- 4.16. INSERIR COTAÇÃO
    -- ========================================================
    --
    -- owner_id vem da negociação.
    -- responsavel_id vem do usuário autenticado.
    -- O snapshot é gravado como JSONB.
    -- ========================================================

    INSERT INTO public.cotacoes (
        negociacao_id,
        owner_id,
        responsavel_id,
        data_cotacao,
        resultado_status,
        motivo_fora_tabela,
        valor_fipe_centavos,
        fipe_codigo,
        fipe_referencia_codigo,
        fipe_referencia_mes,
        fipe_provedor,
        fipe_origem,
        snapshot,
        idempotency_key
    )
    VALUES (
        p_negociacao_id,
        v_owner_id,
        v_user_id,
        p_data_cotacao,
        p_resultado_status,
        p_motivo_fora_tabela,
        p_valor_fipe_centavos,
        p_fipe_codigo,
        p_fipe_referencia_codigo,
        p_fipe_referencia_mes,
        p_fipe_provedor,
        p_fipe_origem,
        p_snapshot,
        p_idempotency_key
    )
    RETURNING
        id,
        numero
    INTO
        v_quote_id,
        v_quote_number;


    -- ========================================================
    -- 4.17. INSERIR PROPOSTA PÚBLICA
    -- ========================================================
    --
    -- A proposta fica vinculada à cotação.
    -- token_hash deve ser SHA-256 do token público em texto.
    -- ========================================================

    INSERT INTO public.propostas (
        cotacao_id,
        owner_id,
        token_hash,
        public_snapshot,
        valida_ate
    )
    VALUES (
        v_quote_id,
        v_owner_id,
        p_token_hash,
        p_public_snapshot,
        p_valida_ate
    )
    RETURNING id
    INTO v_proposal_id;


    -- ========================================================
    -- 4.18. AVANÇAR ETAPA E REGISTRAR HISTÓRICO
    -- ========================================================
    --
    -- Somente novo_lead avança automaticamente para cotacao.
    --
    -- A RPC update_negotiation_stage já existente é utilizada
    -- para atualizar a etapa e registrar o histórico.
    --
    -- O PERFORM permite chamar a função independentemente
    -- de ela retornar void ou outro tipo de resultado.
    --
    -- Como esta chamada ocorre dentro da mesma transação,
    -- uma falha nela desfaz também a cotação e a proposta.
    -- ========================================================

    IF v_negotiation_stage = 'novo_lead' THEN

        PERFORM public.update_negotiation_stage(
            p_negociacao_id,
            'cotacao',
            NULL,
            'Cotação salva e proposta pública gerada.'
        );

        v_negotiation_stage := 'cotacao';

    END IF;


    -- ========================================================
    -- 4.19. RETORNAR RESULTADO
    -- ========================================================

    RETURN QUERY
    SELECT
        v_quote_id,
        v_quote_number,
        v_proposal_id,
        v_negotiation_stage;


END;

$function$;


-- ============================================================
-- 5. PROPRIETÁRIO DA FUNÇÃO
-- ============================================================

ALTER FUNCTION public.save_quote_and_proposal(
    uuid,
    date,
    text,
    text,
    bigint,
    text,
    text,
    text,
    text,
    text,
    jsonb,
    jsonb,
    bytea,
    date,
    uuid
)
OWNER TO postgres;


-- ============================================================
-- 6. PERMISSÕES
-- ============================================================

REVOKE ALL ON FUNCTION public.save_quote_and_proposal(
    uuid,
    date,
    text,
    text,
    bigint,
    text,
    text,
    text,
    text,
    text,
    jsonb,
    jsonb,
    bytea,
    date,
    uuid
)
FROM PUBLIC;


REVOKE ALL ON FUNCTION public.save_quote_and_proposal(
    uuid,
    date,
    text,
    text,
    bigint,
    text,
    text,
    text,
    text,
    text,
    jsonb,
    jsonb,
    bytea,
    date,
    uuid
)
FROM anon;


REVOKE ALL ON FUNCTION public.save_quote_and_proposal(
    uuid,
    date,
    text,
    text,
    bigint,
    text,
    text,
    text,
    text,
    text,
    jsonb,
    jsonb,
    bytea,
    date,
    uuid
)
FROM authenticated;


REVOKE ALL ON FUNCTION public.save_quote_and_proposal(
    uuid,
    date,
    text,
    text,
    bigint,
    text,
    text,
    text,
    text,
    text,
    jsonb,
    jsonb,
    bytea,
    date,
    uuid
)
FROM service_role;


GRANT EXECUTE ON FUNCTION public.save_quote_and_proposal(
    uuid,
    date,
    text,
    text,
    bigint,
    text,
    text,
    text,
    text,
    text,
    jsonb,
    jsonb,
    bytea,
    date,
    uuid
)
TO authenticated;


-- ============================================================
-- FIM DA MIGRATION
-- ============================================================
