do $$
declare
  v_table text;
  v_column record;
begin
  foreach v_table in array array['cotacoes', 'propostas'] loop
    execute format(
      'revoke insert on table public.%I from public, anon, authenticated',
      v_table
    );
    execute format(
      'revoke select on table public.%I from public, anon',
      v_table
    );

    for v_column in
      select column_name
      from information_schema.columns
      where table_schema = 'public'
        and table_name = v_table
    loop
      execute format(
        'revoke insert (%I) on table public.%I from public, anon, authenticated',
        v_column.column_name,
        v_table
      );
      execute format(
        'revoke select (%I) on table public.%I from public, anon',
        v_column.column_name,
        v_table
      );
    end loop;
  end loop;

  revoke update on table public.profiles from public, anon, authenticated;
  for v_column in
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
  loop
    execute format(
      'revoke update (%I) on table public.profiles from public, anon, authenticated',
      v_column.column_name
    );
  end loop;
end;
$$;

drop policy if exists cotacoes_insert on public.cotacoes;
drop policy if exists propostas_insert on public.propostas;
drop policy if exists profiles_update_own_name on public.profiles;
drop policy if exists profiles_update_own_contact on public.profiles;
drop policy if exists negociacoes_insert on public.negociacoes;
drop policy if exists negociacoes_update on public.negociacoes;

create policy profiles_update_own_contact
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy negociacoes_insert
  on public.negociacoes for insert to authenticated
  with check (
    (owner_id = auth.uid() or public.is_administrador())
    and exists (
      select 1
      from public.clientes c
      where c.id = public.negociacoes.cliente_id
        and c.owner_id = public.negociacoes.owner_id
    )
    and exists (
      select 1
      from public.veiculos v
      where v.id = public.negociacoes.veiculo_id
        and v.owner_id = public.negociacoes.owner_id
    )
  );

create policy negociacoes_update
  on public.negociacoes for update to authenticated
  using (owner_id = auth.uid() or public.is_administrador())
  with check (
    (owner_id = auth.uid() or public.is_administrador())
    and exists (
      select 1
      from public.clientes c
      where c.id = public.negociacoes.cliente_id
        and c.owner_id = public.negociacoes.owner_id
    )
    and exists (
      select 1
      from public.veiculos v
      where v.id = public.negociacoes.veiculo_id
        and v.owner_id = public.negociacoes.owner_id
    )
  );

grant update (nome, whatsapp) on public.profiles to authenticated;
grant insert on public.cotacoes, public.propostas to service_role;

revoke truncate on all tables in schema public
  from public, anon, authenticated;

do $$
declare
  v_owner name;
begin
  for v_owner in
    select distinct pg_get_userbyid(owner_oid)::name
    from (
      select c.relowner as owner_oid
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relkind in ('r', 'p', 'S')
      union
      select r.oid
      from pg_roles r
      where r.rolname = current_user
    ) as owners
  loop
    if v_owner <> current_user
      and not pg_has_role(current_user, v_owner, 'MEMBER') then
      raise exception
        'Cannot harden default privileges for public object owner %', v_owner;
    end if;

    execute format(
      'alter default privileges for role %I in schema public revoke all on tables from public, anon, authenticated',
      v_owner
    );
    execute format(
      'alter default privileges for role %I in schema public grant all on tables to service_role',
      v_owner
    );
    execute format(
      'alter default privileges for role %I in schema public grant usage, select on sequences to service_role',
      v_owner
    );
  end loop;
end;
$$;

create or replace function public.open_public_proposal(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'valida_ate', p.valida_ate,
    'snapshot', p.public_snapshot
  )
  from public.propostas p
  where p.token_hash = extensions.digest(convert_to(p_token, 'UTF8'), 'sha256')
    and p.valida_ate >= current_date
    and p.revoked_at is null
  limit 1;
$$;

revoke all on function public.create_profile_for_new_auth_user()
  from public, anon, authenticated, service_role;
revoke all on function public.prevent_quote_snapshot_mutation()
  from public, anon, authenticated, service_role;
revoke all on function private.import_stats(bigint, bigint, bigint)
  from public, anon, authenticated, service_role;
revoke all on function public.import_commercial_data(jsonb, text)
  from public, anon, authenticated, service_role;
grant execute on function public.import_commercial_data(jsonb, text)
  to service_role;
revoke all on function public.is_administrador()
  from public, anon, authenticated, service_role;
grant execute on function public.is_administrador()
  to authenticated, service_role;
revoke all on function public.open_public_proposal(text)
  from public, anon, authenticated, service_role;
grant execute on function public.open_public_proposal(text)
  to anon, authenticated;

do $$
declare
  v_table text;
  v_column record;
begin
  foreach v_table in array array['cotacoes', 'propostas'] loop
    if has_table_privilege('authenticated', format('public.%I', v_table), 'INSERT')
      or has_table_privilege('anon', format('public.%I', v_table), 'INSERT') then
      raise exception 'Direct INSERT remains available on public.%', v_table;
    end if;

    for v_column in
      select column_name
      from information_schema.columns
      where table_schema = 'public'
        and table_name = v_table
    loop
      if has_column_privilege('authenticated', format('public.%I', v_table), v_column.column_name, 'INSERT')
        or has_column_privilege('anon', format('public.%I', v_table), v_column.column_name, 'INSERT')
        or has_column_privilege('anon', format('public.%I', v_table), v_column.column_name, 'SELECT') then
        raise exception 'Column privilege remains on public.%.%', v_table, v_column.column_name;
      end if;
    end loop;

    if has_table_privilege('anon', format('public.%I', v_table), 'SELECT')
      or not has_table_privilege('authenticated', format('public.%I', v_table), 'SELECT')
      or not has_table_privilege('service_role', format('public.%I', v_table), 'INSERT') then
      raise exception 'Unexpected table privileges on public.%', v_table;
    end if;
  end loop;

  if has_table_privilege('authenticated', 'public.profiles', 'UPDATE')
    or not has_column_privilege('authenticated', 'public.profiles', 'nome', 'UPDATE')
    or not has_column_privilege('authenticated', 'public.profiles', 'whatsapp', 'UPDATE')
    or has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE') then
    raise exception 'Unexpected profile UPDATE privileges';
  end if;
end;
$$;
