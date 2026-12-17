alter table public.negociacoes
  add column if not exists valor_fipe_centavos bigint,
  add column if not exists fipe_codigo text,
  add column if not exists fipe_referencia_codigo text,
  add column if not exists fipe_referencia_mes text,
  add column if not exists fipe_provedor text,
  add column if not exists fipe_origem text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.negociacoes'::regclass
      and conname = 'negociacoes_fipe_value_check'
  ) then
    alter table public.negociacoes
      add constraint negociacoes_fipe_value_check
      check (valor_fipe_centavos is null or valor_fipe_centavos >= 0);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.negociacoes'::regclass
      and conname = 'negociacoes_fipe_provider_check'
  ) then
    alter table public.negociacoes
      add constraint negociacoes_fipe_provider_check
      check (
        fipe_provedor is null
        or fipe_provedor in ('parallelum', 'brasilapi', 'manual')
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.negociacoes'::regclass
      and conname = 'negociacoes_fipe_origin_check'
  ) then
    alter table public.negociacoes
      add constraint negociacoes_fipe_origin_check
      check (fipe_origem is null or fipe_origem in ('api', 'manual'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.negociacoes'::regclass
      and conname = 'negociacoes_fipe_consistency_check'
  ) then
    alter table public.negociacoes
      add constraint negociacoes_fipe_consistency_check
      check (
        (
          valor_fipe_centavos is null
          and fipe_codigo is null
          and fipe_referencia_codigo is null
          and fipe_referencia_mes is null
          and fipe_provedor is null
          and fipe_origem is null
        )
        or
        (
          valor_fipe_centavos is not null
          and fipe_origem = 'api'
          and fipe_provedor in ('parallelum', 'brasilapi')
          and nullif(btrim(fipe_codigo), '') is not null
          and nullif(btrim(fipe_referencia_codigo), '') is not null
          and nullif(btrim(fipe_referencia_mes), '') is not null
        )
        or
        (
          valor_fipe_centavos is not null
          and fipe_origem = 'manual'
          and fipe_provedor = 'manual'
        )
      );
  end if;
end;
$$;

revoke update on table public.negociacoes
  from public, anon, authenticated;

grant update (
  owner_id,
  cliente_id,
  veiculo_id,
  base_id,
  uf_circulacao,
  etapa,
  updated_at
) on table public.negociacoes to authenticated;

create or replace function public.create_negotiation_with_fipe(
  p_existing_cliente_id uuid,
  p_cliente_nome text,
  p_cliente_celular text,
  p_cliente_email text,
  p_existing_veiculo_id uuid,
  p_veiculo_placa text,
  p_veiculo_tipo public.vehicle_type,
  p_veiculo_marca text,
  p_veiculo_modelo text,
  p_veiculo_ano_modelo integer,
  p_uf_circulacao text,
  p_fipe_valor_centavos bigint,
  p_fipe_codigo text,
  p_fipe_referencia_codigo text,
  p_fipe_referencia_mes text,
  p_fipe_provedor text,
  p_fipe_origem text
)
returns table (
  negociacao_id uuid,
  cliente_id uuid,
  veiculo_id uuid
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_created record;
  v_fipe_code text := nullif(btrim(p_fipe_codigo), '');
  v_reference_code text := nullif(btrim(p_fipe_referencia_codigo), '');
  v_reference_month text := nullif(btrim(p_fipe_referencia_mes), '');
begin
  if p_fipe_valor_centavos is null or p_fipe_valor_centavos <= 0 then
    raise exception 'O valor FIPE precisa ser maior que zero.'
      using errcode = '22023';
  end if;

  if p_fipe_origem = 'api' then
    if p_fipe_provedor is null
      or p_fipe_provedor not in ('parallelum', 'brasilapi')
      or v_fipe_code is null
      or v_reference_code is null
      or v_reference_month is null then
      raise exception 'Os dados da consulta FIPE estão incompletos.'
        using errcode = '22023';
    end if;
  elsif p_fipe_origem = 'manual' then
    if p_fipe_provedor is distinct from 'manual' then
      raise exception 'A origem manual precisa ser identificada corretamente.'
        using errcode = '22023';
    end if;
  else
    raise exception 'A origem do valor FIPE é inválida.'
      using errcode = '22023';
  end if;

  select *
    into v_created
  from public.create_negotiation(
    p_existing_cliente_id,
    p_cliente_nome,
    p_cliente_celular,
    p_cliente_email,
    p_existing_veiculo_id,
    p_veiculo_placa,
    p_veiculo_tipo,
    p_veiculo_marca,
    p_veiculo_modelo,
    p_veiculo_ano_modelo,
    p_uf_circulacao
  );

  update public.negociacoes
  set valor_fipe_centavos = p_fipe_valor_centavos,
      fipe_codigo = v_fipe_code,
      fipe_referencia_codigo = v_reference_code,
      fipe_referencia_mes = v_reference_month,
      fipe_provedor = p_fipe_provedor,
      fipe_origem = p_fipe_origem
  where id = v_created.negociacao_id
    and owner_id = auth.uid();

  if not found then
    raise exception 'Não foi possível registrar os dados FIPE da negociação.'
      using errcode = '42501';
  end if;

  return query
  select v_created.negociacao_id, v_created.cliente_id, v_created.veiculo_id;
end;
$$;

alter function public.create_negotiation_with_fipe(
  uuid, text, text, text, uuid, text, public.vehicle_type,
  text, text, integer, text, bigint, text, text, text, text, text
) owner to postgres;

revoke all on function public.create_negotiation_with_fipe(
  uuid, text, text, text, uuid, text, public.vehicle_type,
  text, text, integer, text, bigint, text, text, text, text, text
) from public, anon, authenticated, service_role;

grant execute on function public.create_negotiation_with_fipe(
  uuid, text, text, text, uuid, text, public.vehicle_type,
  text, text, integer, text, bigint, text, text, text, text, text
) to authenticated;
