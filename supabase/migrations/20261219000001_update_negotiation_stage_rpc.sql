-- Migration: 20261219000001_update_negotiation_stage_rpc.sql
-- RPC para atualização atômica de etapa com histórico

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
  select id, owner_id, etapa
    into v_negociacao
  from public.negociacoes
  where id = p_negociacao_id;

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

alter function public.update_negotiation_stage(
  uuid, text, text, text
) owner to postgres;

revoke all on function public.update_negotiation_stage(
  uuid, text, text, text
) from public, anon, authenticated, service_role;

grant execute on function public.update_negotiation_stage(
  uuid, text, text, text
) to authenticated;
