-- Preserve the existing RPC signature and privileges.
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

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Usuário não autenticado.'
            USING ERRCODE = '42501';
    END IF;

    IF p_idempotency_key IS NULL THEN
        RAISE EXCEPTION 'Chave de idempotência obrigatória.'
            USING ERRCODE = '22023';
    END IF;

    IF p_negociacao_id IS NULL THEN
        RAISE EXCEPTION 'Negociação obrigatória.'
            USING ERRCODE = '22023';
    END IF;

    IF p_data_cotacao IS NULL THEN
        RAISE EXCEPTION 'Data da cotação obrigatória.'
            USING ERRCODE = '22023';
    END IF;

    IF p_resultado_status IS NULL
       OR p_resultado_status NOT IN (
           'ok',
           'fora_da_tabela'
       ) THEN

        RAISE EXCEPTION 'Status de cotação inválido.'
            USING ERRCODE = '22023';

    END IF;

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

    IF p_valor_fipe_centavos IS NULL
       OR p_valor_fipe_centavos < 0 THEN

        RAISE EXCEPTION 'Valor FIPE inválido.'
            USING ERRCODE = '22023';

    END IF;

    IF p_snapshot IS NULL
       OR jsonb_typeof(p_snapshot) <> 'object' THEN

        RAISE EXCEPTION 'Snapshot interno inválido.'
            USING ERRCODE = '22023';

    END IF;

    IF p_resultado_status = 'ok' THEN
        IF p_public_snapshot IS NULL
           OR jsonb_typeof(p_public_snapshot) <> 'object' THEN

            RAISE EXCEPTION 'Snapshot público inválido.'
                USING ERRCODE = '22023';

        END IF;

        IF p_token_hash IS NULL
           OR octet_length(p_token_hash) <> 32 THEN

            RAISE EXCEPTION 'Hash do token inválido.'
                USING ERRCODE = '22023';

        END IF;

        IF p_valida_ate IS NULL
           OR p_valida_ate < p_data_cotacao THEN

            RAISE EXCEPTION 'Validade da proposta inválida.'
                USING ERRCODE = '22023';

        END IF;

    END IF;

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

    v_is_admin := public.is_administrador();

    IF v_owner_id <> v_user_id
       AND NOT v_is_admin THEN

        RAISE EXCEPTION
            'Você não possui permissão para salvar esta cotação.'
            USING ERRCODE = '42501';

    END IF;

    SELECT
        c.id,
        c.numero,
        p.id
    INTO
        v_existing_quote_id,
        v_existing_quote_number,
        v_existing_proposal_id
    FROM public.cotacoes AS c
    LEFT JOIN public.propostas AS p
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

    IF v_negotiation_stage NOT IN (
        'novo_lead',
        'cotacao',
        'em_negociacao'
    ) THEN

        RAISE EXCEPTION
            'Não é permitido cotar uma negociação na etapa atual.'
            USING ERRCODE = '22023';

    END IF;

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

    IF p_resultado_status = 'ok' THEN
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

        IF v_negotiation_stage = 'novo_lead' THEN

            PERFORM public.update_negotiation_stage(
                p_negociacao_id,
                'cotacao',
                NULL,
                'Cotação salva e proposta pública gerada.'
            );

            v_negotiation_stage := 'cotacao';

        END IF;

    END IF;

    RETURN QUERY
    SELECT
        v_quote_id,
        v_quote_number,
        v_proposal_id,
        v_negotiation_stage;

END;

$function$;

create function public.enforce_negotiation_stage_transition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.etapa = new.etapa then
    return new;
  end if;

  if (old.etapa = 'novo_lead' and new.etapa = 'cotacao' and exists (
    select 1 from public.cotacoes c
    join public.propostas p on p.cotacao_id = c.id
    where c.negociacao_id = old.id and c.resultado_status = 'ok'
  )) or (old.etapa = 'cotacao' and new.etapa = 'em_negociacao')
    or (old.etapa = 'em_negociacao' and new.etapa = 'venda')
    or (old.etapa in ('novo_lead', 'cotacao', 'em_negociacao') and new.etapa = 'perdida') then
    return new;
  end if;

  raise exception 'Transição de etapa inválida.' using errcode = '22023';
end;
$$;

revoke execute on function public.enforce_negotiation_stage_transition() from public;

create trigger enforce_negotiation_stage_transition
before update of etapa on public.negociacoes
for each row execute function public.enforce_negotiation_stage_transition();

create or replace function public.update_negotiation_stage(
  p_negociacao_id uuid,
  p_nova_etapa text,
  p_motivo text default null,
  p_observacao text default null
)
returns table (
  negociacao_id uuid,
  etapa_anterior text,
  nova_etapa text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_negociacao record;
  v_usuario_id uuid := auth.uid();
  v_etapa_anterior text;
begin
  -- Validações iniciais
  if p_negociacao_id is null then
    raise exception 'ID da negociação é obrigatório.'
      using errcode = '22023';
  end if;

  if p_nova_etapa is null or not (p_nova_etapa in ('novo_lead', 'cotacao', 'em_negociacao', 'venda', 'perdida')) then
    raise exception 'Nova etapa é inválida.'
      using errcode = '22023';
  end if;

  -- Busca a negociação e verifica permissão
  select n.id, n.owner_id, n.etapa
    into v_negociacao
  from public.negociacoes n
  where n.id = p_negociacao_id
  for update;

  if not found then
    raise exception 'Negociação não encontrada.'
      using errcode = '42501';
  end if;

  if v_negociacao.owner_id is distinct from v_usuario_id
    and not public.is_administrador() then
    raise exception 'Você não tem permissão para alterar esta negociação.'
      using errcode = '42501';
  end if;

  v_etapa_anterior := v_negociacao.etapa;

  -- Se a etapa não mudou, não faz nada (retorna estado atual)
  if v_etapa_anterior = p_nova_etapa then
    return query select v_negociacao.id, v_etapa_anterior, p_nova_etapa;
    return;
  end if;

  -- Validação: motivo obrigatório para perdida
  if p_nova_etapa = 'perdida' and (p_motivo is null or btrim(p_motivo) = '') then
    raise exception 'O motivo da perda é obrigatório.'
      using errcode = '22023';
  end if;

  -- Atualiza a etapa na negociação
  update public.negociacoes
  set etapa = p_nova_etapa,
      updated_at = now()
  where id = p_negociacao_id
    and (owner_id = v_usuario_id or public.is_administrador());

  if not found then
    raise exception 'Não foi possível atualizar a negociação.'
      using errcode = '42501';
  end if;

  -- Registra no histórico
  insert into public.negociacao_historico (
    negociacao_id,
    etapa_anterior,
    nova_etapa,
    usuario_id,
    motivo,
    observacao
  ) values (
    p_negociacao_id,
    v_etapa_anterior,
    p_nova_etapa,
    v_usuario_id,
    p_motivo,
    p_observacao
  );

  return query select v_negociacao.id, v_etapa_anterior, p_nova_etapa;
end;
$$;

-- Stage changes go through the RPCs so that the audit history is preserved.
revoke update (etapa) on table public.negociacoes from authenticated;
