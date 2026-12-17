alter table public.profiles
  add column if not exists base_id text;

do $$
declare
  v_type oid;
  v_profile_attnum smallint;
  v_base_attnum smallint;
  v_fk record;
begin
  select a.atttypid, a.attnum
    into v_type, v_profile_attnum
  from pg_attribute a
  where a.attrelid = 'public.profiles'::regclass
    and a.attname = 'base_id'
    and not a.attisdropped;

  if v_type is distinct from 'text'::regtype::oid then
    raise exception 'public.profiles.base_id precisa ser text.';
  end if;

  select a.attnum into v_base_attnum
  from pg_attribute a
  where a.attrelid = 'public.bases'::regclass
    and a.attname = 'id'
    and not a.attisdropped;

  select c.contype, c.confrelid, c.conkey, c.confkey,
         c.confupdtype, c.confdeltype, c.convalidated
    into v_fk
  from pg_constraint c
  where c.conrelid = 'public.profiles'::regclass
    and c.conname = 'profiles_base_id_fkey';

  if found then
    if v_fk.contype <> 'f'
      or v_fk.confrelid <> 'public.bases'::regclass
      or v_fk.conkey is distinct from array[v_profile_attnum]
      or v_fk.confkey is distinct from array[v_base_attnum]
      or v_fk.confupdtype <> 'c'
      or v_fk.confdeltype <> 'r' then
      raise exception 'profiles_base_id_fkey existe com definição incompatível.';
    end if;

    if not v_fk.convalidated then
      alter table public.profiles
        validate constraint profiles_base_id_fkey;
    end if;
  else
    alter table public.profiles
      add constraint profiles_base_id_fkey
      foreign key (base_id)
      references public.bases(id)
      on update cascade
      on delete restrict;
  end if;
end;
$$;

create index if not exists profiles_base_id_idx
  on public.profiles(base_id);

alter default privileges for role postgres in schema public
  grant all on tables to service_role;
alter default privileges for role postgres in schema public
  grant usage, select on sequences to service_role;

revoke update on table public.profiles
  from public, anon, authenticated, service_role;

do $$
declare
  v_column record;
begin
  for v_column in
    select c.column_name
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = 'profiles'
  loop
    execute format(
      'revoke update (%I) on table public.profiles ' ||
      'from public, anon, authenticated, service_role',
      v_column.column_name
    );
  end loop;
end;
$$;

grant update (nome, whatsapp) on public.profiles
  to authenticated, service_role;

create or replace function public.admin_set_profile_base(
  p_profile_id uuid,
  p_base_id text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_administrador() then
    raise exception 'Ação não autorizada.'
      using errcode = '42501';
  end if;

  if p_profile_id is null
    or not exists (
      select 1
      from public.profiles p
      where p.id = p_profile_id
    ) then
    raise exception 'Perfil inexistente.'
      using errcode = '22023';
  end if;

  if p_base_id is not null
    and not exists (
      select 1
      from public.bases b
      where b.id = p_base_id
    ) then
    raise exception 'Base inexistente.'
      using errcode = '22023';
  end if;

  update public.profiles
  set base_id = p_base_id,
      updated_at = now()
  where id = p_profile_id;
end;
$$;

alter function public.admin_set_profile_base(uuid, text)
  owner to postgres;

revoke all on function public.admin_set_profile_base(uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.admin_set_profile_base(uuid, text)
  to authenticated;

revoke insert on table public.negociacoes
  from public, anon, authenticated, service_role;

do $$
declare
  v_column record;
begin
  for v_column in
    select c.column_name
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = 'negociacoes'
  loop
    execute format(
      'revoke insert (%I) on table public.negociacoes ' ||
      'from public, anon, authenticated, service_role',
      v_column.column_name
    );
  end loop;
end;
$$;

drop policy if exists negociacoes_insert on public.negociacoes;

create or replace function public.prevent_nonadmin_negotiation_base_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.base_id is distinct from new.base_id
    and not public.is_administrador() then
    raise exception 'Somente um administrador pode alterar a base da negociação.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

alter function public.prevent_nonadmin_negotiation_base_change()
  owner to postgres;

revoke all on function public.prevent_nonadmin_negotiation_base_change()
  from public, anon, authenticated, service_role;

drop trigger if exists negociacoes_base_change_admin_only
  on public.negociacoes;

create trigger negociacoes_base_change_admin_only
before update of base_id on public.negociacoes
for each row
execute function public.prevent_nonadmin_negotiation_base_change();

create or replace function public.create_negotiation(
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
  p_uf_circulacao text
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
  v_user_id uuid := auth.uid();
  v_base_id text;
  v_uf text := upper(btrim(p_uf_circulacao));
  v_regional_id text;
  v_cliente_id uuid;
  v_veiculo_id uuid;
  v_negociacao_id uuid;
begin
  if v_user_id is null then
    raise exception 'Autenticação obrigatória.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = v_user_id
  ) then
    raise exception 'Perfil autenticado inexistente.'
      using errcode = '42501';
  end if;

  select p.base_id into v_base_id
  from public.profiles p
  where p.id = v_user_id;

  if v_base_id is null then
    raise exception 'O perfil ainda não possui uma base associada.'
      using errcode = '23514';
  end if;

  if v_uf is null or v_uf !~ '^[A-Z]{2}$' then
    raise exception 'UF inválida.'
      using errcode = '22023';
  end if;

  select ru.regional_id into v_regional_id
  from public.regional_ufs ru
  where ru.uf = v_uf;

  if not found then
    raise exception 'UF sem regional.'
      using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.bases b
    join public.base_regionais br on br.base_id = b.id
    where b.id = v_base_id
      and br.regional_id = v_regional_id
  ) then
    raise exception 'A base associada não atende à regional da UF.'
      using errcode = '23514';
  end if;

  if p_existing_cliente_id is not null then
    if p_cliente_nome is not null
      or p_cliente_celular is not null
      or p_cliente_email is not null then
      raise exception 'Envie cliente existente ou dados de cliente novo, não ambos.'
        using errcode = '22023';
    end if;

    select c.id into v_cliente_id
    from public.clientes c
    where c.id = p_existing_cliente_id
      and c.owner_id = v_user_id;

    if not found then
      raise exception 'Cliente inexistente ou não autorizado.'
        using errcode = '42501';
    end if;
  else
    if nullif(btrim(p_cliente_nome), '') is null
      or nullif(btrim(p_cliente_celular), '') is null then
      raise exception 'Nome e celular do cliente são obrigatórios.'
        using errcode = '22023';
    end if;

    insert into public.clientes (owner_id, nome, celular, email)
    values (
      v_user_id,
      btrim(p_cliente_nome),
      btrim(p_cliente_celular),
      nullif(btrim(p_cliente_email), '')
    )
    returning id into v_cliente_id;
  end if;

  if p_existing_veiculo_id is not null then
    if p_veiculo_placa is not null
      or p_veiculo_tipo is not null
      or p_veiculo_marca is not null
      or p_veiculo_modelo is not null
      or p_veiculo_ano_modelo is not null then
      raise exception 'Envie veículo existente ou dados de veículo novo, não ambos.'
        using errcode = '22023';
    end if;

    select v.id into v_veiculo_id
    from public.veiculos v
    where v.id = p_existing_veiculo_id
      and v.owner_id = v_user_id;

    if not found then
      raise exception 'Veículo inexistente ou não autorizado.'
        using errcode = '42501';
    end if;
  else
    if p_veiculo_tipo is null
      or nullif(btrim(p_veiculo_marca), '') is null
      or nullif(btrim(p_veiculo_modelo), '') is null then
      raise exception 'Tipo, marca e modelo do veículo são obrigatórios.'
        using errcode = '22023';
    end if;

    insert into public.veiculos (
      owner_id, placa, tipo, marca, modelo, ano_modelo
    )
    values (
      v_user_id,
      nullif(btrim(p_veiculo_placa), ''),
      p_veiculo_tipo,
      btrim(p_veiculo_marca),
      btrim(p_veiculo_modelo),
      p_veiculo_ano_modelo
    )
    returning id into v_veiculo_id;
  end if;

  insert into public.negociacoes (
    owner_id, cliente_id, veiculo_id, base_id, uf_circulacao, etapa
  )
  values (
    v_user_id,
    v_cliente_id,
    v_veiculo_id,
    v_base_id,
    v_uf,
    'novo_lead'
  )
  returning id into v_negociacao_id;

  return query
  select v_negociacao_id, v_cliente_id, v_veiculo_id;
end;
$$;

alter function public.create_negotiation(
  uuid, text, text, text, uuid, text, public.vehicle_type,
  text, text, integer, text
) owner to postgres;

revoke all on function public.create_negotiation(
  uuid, text, text, text, uuid, text, public.vehicle_type,
  text, text, integer, text
) from public, anon, authenticated, service_role;

grant execute on function public.create_negotiation(
  uuid, text, text, text, uuid, text, public.vehicle_type,
  text, text, integer, text
) to authenticated;

do $$
declare
  v_column record;
begin
  if has_table_privilege('authenticated', 'public.profiles', 'UPDATE')
    or has_table_privilege('service_role', 'public.profiles', 'UPDATE')
    or has_column_privilege('authenticated', 'public.profiles', 'base_id', 'UPDATE')
    or has_column_privilege('service_role', 'public.profiles', 'base_id', 'UPDATE') then
    raise exception 'UPDATE indevido em profiles permanece disponível.';
  end if;

  for v_column in
    select c.column_name
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = 'profiles'
  loop
    if has_column_privilege(
         'authenticated', 'public.profiles', v_column.column_name, 'UPDATE'
       ) is distinct from (v_column.column_name in ('nome', 'whatsapp'))
      or has_column_privilege(
         'service_role', 'public.profiles', v_column.column_name, 'UPDATE'
       ) is distinct from (v_column.column_name in ('nome', 'whatsapp')) then
      raise exception 'Privilégio UPDATE inesperado em profiles.%', v_column.column_name;
    end if;
  end loop;

  if has_table_privilege('anon', 'public.negociacoes', 'INSERT')
    or has_table_privilege('authenticated', 'public.negociacoes', 'INSERT')
    or has_table_privilege('service_role', 'public.negociacoes', 'INSERT') then
    raise exception 'INSERT direto em negociacoes permanece disponível.';
  end if;

  for v_column in
    select c.column_name
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = 'negociacoes'
  loop
    if has_column_privilege(
         'anon', 'public.negociacoes', v_column.column_name, 'INSERT'
       )
      or has_column_privilege(
         'authenticated', 'public.negociacoes', v_column.column_name, 'INSERT'
       )
      or has_column_privilege(
         'service_role', 'public.negociacoes', v_column.column_name, 'INSERT'
       ) then
      raise exception 'Privilégio INSERT inesperado em negociacoes.%', v_column.column_name;
    end if;
  end loop;

  if not has_function_privilege(
       'authenticated',
       'public.create_negotiation(uuid,text,text,text,uuid,text,public.vehicle_type,text,text,integer,text)',
       'EXECUTE'
     )
    or has_function_privilege(
       'anon',
       'public.create_negotiation(uuid,text,text,text,uuid,text,public.vehicle_type,text,text,integer,text)',
       'EXECUTE'
     )
    or has_function_privilege(
       'service_role',
       'public.create_negotiation(uuid,text,text,text,uuid,text,public.vehicle_type,text,text,integer,text)',
       'EXECUTE'
     )
    or not has_function_privilege(
       'authenticated', 'public.admin_set_profile_base(uuid,text)', 'EXECUTE'
     )
    or has_function_privilege(
       'anon', 'public.admin_set_profile_base(uuid,text)', 'EXECUTE'
     )
    or has_function_privilege(
       'service_role', 'public.admin_set_profile_base(uuid,text)', 'EXECUTE'
     ) then
    raise exception 'Privilégios EXECUTE inesperados nas RPCs.';
  end if;

  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'admin_set_profile_base',
        'create_negotiation'
      )
      and (
        not p.prosecdef
        or not coalesce(p.proconfig, array[]::text[])
          @> array['search_path=""']
        or pg_get_userbyid(p.proowner) <> 'postgres'
      )
  ) then
    raise exception 'RPC sensível sem SECURITY DEFINER, search_path fixado ou owner confiável.';
  end if;

  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'prevent_nonadmin_negotiation_base_change'
      and (
        p.prosecdef
        or not coalesce(p.proconfig, array[]::text[])
          @> array['search_path=""']
        or pg_get_userbyid(p.proowner) <> 'postgres'
      )
  ) then
    raise exception 'Trigger de base com configuração de segurança inesperada.';
  end if;
end;
$$;
