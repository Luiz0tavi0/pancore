\set ON_ERROR_STOP on

begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(7);

create table public.security_default_privileges_probe (
  id bigint generated always as identity primary key
);

do $$
declare
  v_table record;
  v_table_name text;
  v_column record;
  v_sequence text;
begin
  for v_table in
    select c.oid, c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p', 'f')
  loop
    if has_table_privilege('anon', v_table.oid, 'TRUNCATE')
      or has_table_privilege('authenticated', v_table.oid, 'TRUNCATE') then
      raise exception 'anon/authenticated can TRUNCATE public.%', v_table.relname;
    end if;
  end loop;

  if not has_table_privilege('postgres', 'public.security_default_privileges_probe', 'TRUNCATE') then
    raise exception 'postgres lost TRUNCATE on its test table';
  end if;

  foreach v_table_name in array array['cotacoes', 'propostas', 'security_default_privileges_probe'] loop
    if not has_table_privilege('service_role', format('public.%I', v_table_name), 'SELECT')
      or not has_table_privilege('service_role', format('public.%I', v_table_name), 'INSERT')
      or not has_table_privilege('service_role', format('public.%I', v_table_name), 'UPDATE')
      or not has_table_privilege('service_role', format('public.%I', v_table_name), 'DELETE')
      or not has_table_privilege('service_role', format('public.%I', v_table_name), 'TRUNCATE') then
      raise exception 'service_role privileges are incomplete on public.%', v_table_name;
    end if;
  end loop;

  if has_table_privilege('authenticated', 'public.cotacoes', 'INSERT')
    or has_table_privilege('authenticated', 'public.propostas', 'INSERT')
    or has_table_privilege('anon', 'public.cotacoes', 'INSERT')
    or has_table_privilege('anon', 'public.propostas', 'INSERT')
    or has_table_privilege('anon', 'public.cotacoes', 'SELECT')
    or has_table_privilege('anon', 'public.propostas', 'SELECT') then
    raise exception 'Direct quote/proposal access remains available to anon/authenticated';
  end if;

  if has_table_privilege('anon', 'public.security_default_privileges_probe', 'SELECT')
    or has_table_privilege('anon', 'public.security_default_privileges_probe', 'INSERT')
    or has_table_privilege('anon', 'public.security_default_privileges_probe', 'UPDATE')
    or has_table_privilege('anon', 'public.security_default_privileges_probe', 'DELETE')
    or has_table_privilege('authenticated', 'public.security_default_privileges_probe', 'SELECT')
    or has_table_privilege('authenticated', 'public.security_default_privileges_probe', 'INSERT')
    or has_table_privilege('authenticated', 'public.security_default_privileges_probe', 'UPDATE')
    or has_table_privilege('authenticated', 'public.security_default_privileges_probe', 'DELETE') then
    raise exception 'Default table privileges grant access to new public tables';
  end if;

  foreach v_table_name in array array['cotacoes', 'propostas'] loop
    for v_column in
      select column_name
      from information_schema.columns
      where table_schema = 'public'
        and table_name = v_table_name
    loop
      if has_column_privilege('authenticated', format('public.%I', v_table_name), v_column.column_name, 'INSERT')
        or has_column_privilege('anon', format('public.%I', v_table_name), v_column.column_name, 'INSERT')
        or has_column_privilege('anon', format('public.%I', v_table_name), v_column.column_name, 'SELECT') then
        raise exception 'Unexpected column privilege on public.%.%', v_table_name, v_column.column_name;
      end if;
    end loop;
  end loop;

  if has_table_privilege('authenticated', 'public.profiles', 'UPDATE') then
    raise exception 'authenticated has table-level UPDATE on profiles';
  end if;
  if has_table_privilege('service_role', 'public.profiles', 'UPDATE') then
    raise exception 'service_role has table-level UPDATE on profiles';
  end if;
  for v_column in
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
  loop
    if has_column_privilege('authenticated', 'public.profiles', v_column.column_name, 'UPDATE')
      is distinct from (v_column.column_name in ('nome', 'whatsapp')) then
      raise exception 'Unexpected profile UPDATE privilege on column %', v_column.column_name;
    end if;
    if has_column_privilege('service_role', 'public.profiles', v_column.column_name, 'UPDATE')
      is distinct from (v_column.column_name in ('nome', 'whatsapp')) then
      raise exception 'Unexpected service_role profile UPDATE privilege on column %', v_column.column_name;
    end if;
  end loop;

  if has_table_privilege('anon', 'public.negociacoes', 'INSERT')
    or has_table_privilege('authenticated', 'public.negociacoes', 'INSERT')
    or has_table_privilege('service_role', 'public.negociacoes', 'INSERT') then
    raise exception 'Direct INSERT remains available on negociacoes';
  end if;
  if has_column_privilege(
    'authenticated', 'public.negociacoes', 'valor_fipe_centavos', 'UPDATE'
  ) or has_column_privilege(
    'authenticated', 'public.negociacoes', 'fipe_origem', 'UPDATE'
  ) then
    raise exception 'Authenticated can alter stored FIPE values outside the transaction RPC';
  end if;
  for v_column in
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'negociacoes'
  loop
    if has_column_privilege('anon', 'public.negociacoes', v_column.column_name, 'INSERT')
      or has_column_privilege('authenticated', 'public.negociacoes', v_column.column_name, 'INSERT')
      or has_column_privilege('service_role', 'public.negociacoes', v_column.column_name, 'INSERT') then
      raise exception 'Unexpected INSERT privilege on negociacoes.%', v_column.column_name;
    end if;
  end loop;

  v_sequence := pg_get_serial_sequence('public.security_default_privileges_probe', 'id');
  if not has_sequence_privilege('service_role', v_sequence, 'USAGE')
    or not has_sequence_privilege('service_role', v_sequence, 'SELECT') then
    raise exception 'service_role lost privileges on the test identity sequence';
  end if;
  v_sequence := pg_get_serial_sequence('public.cotacoes', 'numero');
  if not has_sequence_privilege('service_role', v_sequence, 'USAGE')
    or not has_sequence_privilege('service_role', v_sequence, 'SELECT') then
    raise exception 'service_role lost privileges on the quote identity sequence';
  end if;

  if not has_function_privilege('authenticated', 'public.is_administrador()', 'EXECUTE')
    or has_function_privilege('anon', 'public.is_administrador()', 'EXECUTE')
    or not has_function_privilege('anon', 'public.open_public_proposal(text)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.open_public_proposal(text)', 'EXECUTE')
    or has_function_privilege('anon', 'public.import_commercial_data(jsonb, text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.import_commercial_data(jsonb, text)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.import_commercial_data(jsonb, text)', 'EXECUTE')
    or not has_function_privilege(
      'authenticated',
      'public.admin_set_profile_base(uuid, text)',
      'EXECUTE'
    )
    or has_function_privilege(
      'anon',
      'public.admin_set_profile_base(uuid, text)',
      'EXECUTE'
    )
    or has_function_privilege(
      'service_role',
      'public.admin_set_profile_base(uuid, text)',
      'EXECUTE'
    )
    or not has_function_privilege(
      'authenticated',
      'public.create_negotiation(uuid, text, text, text, uuid, text, public.vehicle_type, text, text, integer, text)',
      'EXECUTE'
    )
    or has_function_privilege(
      'anon',
      'public.create_negotiation(uuid, text, text, text, uuid, text, public.vehicle_type, text, text, integer, text)',
      'EXECUTE'
    )
    or has_function_privilege(
      'service_role',
      'public.create_negotiation(uuid, text, text, text, uuid, text, public.vehicle_type, text, text, integer, text)',
      'EXECUTE'
    )
    or not has_function_privilege(
      'authenticated',
      'public.create_negotiation_with_fipe(uuid, text, text, text, uuid, text, public.vehicle_type, text, text, integer, text, bigint, text, text, text, text, text)',
      'EXECUTE'
    )
    or has_function_privilege(
      'anon',
      'public.create_negotiation_with_fipe(uuid, text, text, text, uuid, text, public.vehicle_type, text, text, integer, text, bigint, text, text, text, text, text)',
      'EXECUTE'
    )
    or has_function_privilege(
      'service_role',
      'public.create_negotiation_with_fipe(uuid, text, text, text, uuid, text, public.vehicle_type, text, text, integer, text, bigint, text, text, text, text, text)',
      'EXECUTE'
    ) then
    raise exception 'Unexpected sensitive function EXECUTE privileges';
  end if;

  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'is_administrador',
        'open_public_proposal',
        'import_commercial_data',
        'create_profile_for_new_auth_user',
        'admin_set_profile_base',
        'create_negotiation',
        'create_negotiation_with_fipe'
      )
      and (not p.prosecdef or not coalesce(p.proconfig, array[]::text[]) @> array['search_path=""'])
  ) then
    raise exception 'A SECURITY DEFINER function is missing its pinned search_path';
  end if;
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'prevent_quote_snapshot_mutation'
      and (p.prosecdef or not coalesce(p.proconfig, array[]::text[]) @> array['search_path=""'])
  ) then
    raise exception 'Snapshot trigger function has unexpected security settings';
  end if;
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'admin_set_profile_base',
        'create_negotiation',
        'create_negotiation_with_fipe'
      )
      and pg_get_userbyid(p.proowner) <> 'postgres'
  ) then
    raise exception 'A sensitive RPC has an untrusted owner';
  end if;
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'prevent_nonadmin_negotiation_base_change'
      and (
        p.prosecdef
        or not coalesce(p.proconfig, array[]::text[]) @> array['search_path=""']
        or pg_get_userbyid(p.proowner) <> 'postgres'
      )
  ) then
    raise exception 'Negotiation base trigger function has unexpected security settings';
  end if;
end;
$$;
select extensions.ok(true, 'Effective privileges, defaults, sequences, and function grants');

insert into public.regionais (id, nome)
values
  ('security-test-regional', 'Security test regional'),
  ('security-other-regional', 'Security other regional');
insert into public.regional_ufs (uf, regional_id)
values
  ('ZZ', 'security-test-regional'),
  ('YY', 'security-other-regional');
insert into public.bases (id, nome, publico)
values ('security-test-base', 'Security test base', 'interno');
insert into public.bases (id, nome, publico)
values ('security-test-base-b', 'Security test base B', 'interno');
insert into public.base_regionais (base_id, regional_id)
values
  ('security-test-base', 'security-test-regional'),
  ('security-test-base-b', 'security-test-regional');

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data
)
values
  (
    '11111111-1111-4111-8111-111111111111',
    'authenticated', 'authenticated', 'rls-seller-a@example.test', '',
    now(), '{}', '{"role":"administrador","whatsapp":"+5511999999999"}'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'authenticated', 'authenticated', 'rls-seller-b@example.test', '',
    now(), '{}', '{}'
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    'authenticated', 'authenticated', 'rls-admin@example.test', '',
    now(), '{}', '{}'
  );

update public.profiles
set role = 'administrador'
where id = '33333333-3333-4333-8333-333333333333';

set local role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);
select public.admin_set_profile_base(
  '11111111-1111-4111-8111-111111111111',
  'security-test-base'
);
select public.admin_set_profile_base(
  '33333333-3333-4333-8333-333333333333',
  'security-test-base'
);
reset role;

do $$
begin
  if exists (
    select 1 from public.profiles
    where id in (
      '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222'
    )
      and role <> 'vendedor'
  ) then
    raise exception 'auth metadata elevated a new user role';
  end if;
  if (select whatsapp from public.profiles where id = '11111111-1111-4111-8111-111111111111')
      is distinct from '+5511999999999' then
    raise exception 'auth metadata did not initialize profile WhatsApp';
  end if;
end;
$$;
select extensions.ok(true, 'Auth profile creation ignores role metadata and stores WhatsApp');

insert into public.clientes (id, owner_id, nome, celular)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '11111111-1111-4111-8111-111111111111', 'Seller A client', '111'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '22222222-2222-4222-8222-222222222222', 'Seller B client', '222');
insert into public.veiculos (id, owner_id, tipo, marca, modelo)
values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', '11111111-1111-4111-8111-111111111111', 'carro', 'Marca A', 'Modelo A'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', '22222222-2222-4222-8222-222222222222', 'carro', 'Marca B', 'Modelo B');
insert into public.negociacoes (id, owner_id, cliente_id, veiculo_id, base_id, uf_circulacao, etapa)
values
  (
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'security-test-base', 'ZZ', 'cotacao'
  ),
  (
    'ffffffff-ffff-4fff-8fff-ffffffffffff',
    '22222222-2222-4222-8222-222222222222',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'security-test-base', 'ZZ', 'cotacao'
  );

insert into public.cotacoes (
  id, negociacao_id, owner_id, responsavel_id, data_cotacao,
  resultado_status, valor_fipe_centavos, fipe_origem, snapshot
)
values
  (
    '99999999-9999-4999-8999-999999999999',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    current_date, 'ok', 100000, 'manual', '{"status":"ok","seller":"a"}'
  ),
  (
    '99999999-9999-4999-8999-999999999998',
    'ffffffff-ffff-4fff-8fff-ffffffffffff',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    current_date, 'ok', 100000, 'manual', '{"status":"ok","seller":"b"}'
  ),
  (
    '99999999-9999-4999-8999-999999999997',
    'ffffffff-ffff-4fff-8fff-ffffffffffff',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    current_date, 'ok', 100000, 'manual', '{"status":"expired"}'
  ),
  (
    '99999999-9999-4999-8999-999999999996',
    'ffffffff-ffff-4fff-8fff-ffffffffffff',
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    current_date, 'ok', 100000, 'manual', '{"status":"revoked"}'
  );

insert into public.propostas (cotacao_id, owner_id, token_hash, public_snapshot, valida_ate)
values
  (
    '99999999-9999-4999-8999-999999999999',
    '11111111-1111-4111-8111-111111111111',
    extensions.digest(convert_to('rls-valid-token-a', 'UTF8'), 'sha256'),
    '{"cliente":{"nome":"Cliente A"},"veiculo":{"marca":"Marca A"},"planos":[]}',
    current_date + 7
  ),
  (
    '99999999-9999-4999-8999-999999999997',
    '22222222-2222-4222-8222-222222222222',
    extensions.digest(convert_to('rls-valid-token-b', 'UTF8'), 'sha256'),
    '{"cliente":{"nome":"Cliente B"},"veiculo":{"marca":"Marca B"},"planos":[]}',
    current_date + 7
  ),
  (
    '99999999-9999-4999-8999-999999999996',
    '22222222-2222-4222-8222-222222222222',
    extensions.digest(convert_to('rls-expired-token', 'UTF8'), 'sha256'),
    '{"cliente":{"nome":"Expired"}}',
    current_date - 1
  ),
  (
    '99999999-9999-4999-8999-999999999998',
    '22222222-2222-4222-8222-222222222222',
    extensions.digest(convert_to('rls-revoked-token', 'UTF8'), 'sha256'),
    '{"cliente":{"nome":"Revoked"}}',
    current_date + 7
  );

update public.propostas
set revoked_at = now()
where token_hash = extensions.digest(convert_to('rls-revoked-token', 'UTF8'), 'sha256');

create function public.security_test_fail_negotiation_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if pg_catalog.current_setting('app.security_test_fail_negotiation', true) = 'on' then
    raise exception 'Expected transaction rollback test failure.'
      using errcode = 'ZX001';
  end if;

  return new;
end;
$$;

revoke all on function public.security_test_fail_negotiation_insert()
  from public, anon, authenticated, service_role;

create trigger security_test_fail_negotiation_insert
before insert on public.negociacoes
for each row
execute function public.security_test_fail_negotiation_insert();

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);

do $$
declare
  v_workflow_quote record;
  v_workflow_retry record;
  v_rows bigint;
  v_created record;
  v_reused record;
begin
  if public.is_administrador() then
    raise exception 'seller was treated as administrator';
  end if;

  if (select count(*) from public.clientes) <> 1
    or (select count(*) from public.veiculos) <> 1
    or (select count(*) from public.negociacoes) <> 1
    or (select count(*) from public.cotacoes) <> 1
    or (select count(*) from public.propostas) <> 1
    or (select count(*) from public.profiles) <> 1 then
    raise exception 'seller can read another user records';
  end if;

  update public.profiles set nome = 'Seller A renamed'
  where id = '11111111-1111-4111-8111-111111111111';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'seller could not update own profile name';
  end if;

  update public.profiles set whatsapp = '+5511888888888'
  where id = '11111111-1111-4111-8111-111111111111';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'seller could not update own WhatsApp';
  end if;

  update public.profiles set nome = 'Unauthorized name'
  where id = '22222222-2222-4222-8222-222222222222';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller updated another user profile';
  end if;

  begin
    update public.profiles set role = 'administrador'
    where id = '11111111-1111-4111-8111-111111111111';
    raise exception 'seller changed own role';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.profiles set updated_at = now()
    where id = '11111111-1111-4111-8111-111111111111';
    raise exception 'seller updated a non-editable profile column';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.profiles
    set base_id = 'security-test-base-b'
    where id = '11111111-1111-4111-8111-111111111111';
    raise exception 'seller changed own profile base';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.admin_set_profile_base(
      '22222222-2222-4222-8222-222222222222',
      'security-test-base'
    );
    raise exception 'seller executed the administrator base assignment';
  exception when insufficient_privilege then
    null;
  end;

  update public.clientes set nome = 'Unauthorized client'
  where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller updated another user client';
  end if;
  delete from public.clientes where id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller deleted another user client';
  end if;

  update public.veiculos set modelo = 'Unauthorized model'
  where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller updated another user vehicle';
  end if;
  delete from public.veiculos where id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller deleted another user vehicle';
  end if;

  begin
    update public.negociacoes set etapa = 'em_negociacao'
    where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
    raise exception 'seller updated another negotiation stage directly';
  exception when insufficient_privilege then
    null;
  end;
  begin
    delete from public.negociacoes where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then
      raise exception 'seller deleted another user negotiation';
    end if;
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.cotacoes set snapshot = '{"status":"unauthorized"}'
    where id = '99999999-9999-4999-8999-999999999998';
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then
      raise exception 'seller updated another user quote';
    end if;
  exception when insufficient_privilege then
    null;
  end;
  begin
    delete from public.cotacoes
    where id = '99999999-9999-4999-8999-999999999998';
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then
      raise exception 'seller deleted another user quote';
    end if;
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.propostas set public_snapshot = '{"unauthorized":true}'
    where cotacao_id = '99999999-9999-4999-8999-999999999998';
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then
      raise exception 'seller updated another user proposal';
    end if;
  exception when insufficient_privilege then
    null;
  end;
  begin
    delete from public.propostas
    where cotacao_id = '99999999-9999-4999-8999-999999999998';
    get diagnostics v_rows = row_count;
    if v_rows <> 0 then
      raise exception 'seller deleted another user proposal';
    end if;
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.negociacoes (
      owner_id, cliente_id, veiculo_id, base_id, uf_circulacao, etapa
    ) values (
      '11111111-1111-4111-8111-111111111111',
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      'security-test-base', 'ZZ', 'cotacao'
    );
    raise exception 'seller linked own negotiation to another user client';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.negociacoes (
      owner_id, cliente_id, veiculo_id, base_id, uf_circulacao, etapa
    ) values (
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      'security-test-base', 'ZZ', 'cotacao'
    );
    raise exception 'seller linked own negotiation to another user vehicle';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.negociacoes
    set cliente_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    raise exception 'seller changed negotiation to another user client';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.negociacoes
    set veiculo_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    raise exception 'seller changed negotiation to another user vehicle';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.negociacoes
    set etapa = 'em_negociacao'
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    raise exception 'seller changed own stage outside the RPC';
  exception when insufficient_privilege then
    null;
  end;
  perform public.update_negotiation_stage('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'em_negociacao');
  begin
    update public.negociacoes
    set valor_fipe_centavos = 1
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    raise exception 'seller changed stored FIPE value outside the transaction RPC';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.negociacoes
    set base_id = 'security-test-base-b'
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    raise exception 'seller changed negotiation base';
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.negociacoes (
      owner_id, cliente_id, veiculo_id, base_id, uf_circulacao, etapa
    ) values (
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      'security-test-base', 'ZZ', 'novo_lead'
    );
    raise exception 'seller inserted a negotiation directly';
  exception when insufficient_privilege then
    null;
  end;

  select * into v_created
  from public.create_negotiation(
    null,
    'RPC New Client',
    '333',
    null,
    null,
    'RPC-VEHICLE-A',
    'carro',
    'Marca RPC',
    'Modelo RPC',
    2020,
    'zz'
  );
  if v_created.negociacao_id is null
    or v_created.cliente_id is null
    or v_created.veiculo_id is null
    or not exists (
      select 1
      from public.negociacoes n
      where n.id = v_created.negociacao_id
        and n.owner_id = '11111111-1111-4111-8111-111111111111'
        and n.cliente_id = v_created.cliente_id
        and n.veiculo_id = v_created.veiculo_id
        and n.base_id = 'security-test-base'
        and n.uf_circulacao = 'ZZ'
        and n.etapa = 'novo_lead'
    )
    or not exists (
      select 1 from public.clientes c
      where c.id = v_created.cliente_id
        and c.owner_id = '11111111-1111-4111-8111-111111111111'
    )
    or not exists (
      select 1 from public.veiculos v
      where v.id = v_created.veiculo_id
        and v.owner_id = '11111111-1111-4111-8111-111111111111'
    ) then
    raise exception 'RPC did not create an owned negotiation using the profile base';
  end if;

  -- Roll back workflow fixtures before the later RLS assertions count records.
  begin
    begin
      perform public.update_negotiation_stage(v_created.negociacao_id, 'cotacao');
      raise exception 'lead advanced without a proposal';
    exception when invalid_parameter_value then
      null;
    end;

    select * into v_workflow_quote from public.save_quote_and_proposal(
      v_created.negociacao_id, current_date, 'fora_da_tabela', 'nao_coberto',
      7782900, null, null, null, 'manual', 'manual', '{}'::jsonb, null, null, null,
      '91000000-0000-4000-8000-000000000001'
    );
    select * into v_workflow_retry from public.save_quote_and_proposal(
      v_created.negociacao_id, current_date, 'fora_da_tabela', 'nao_coberto',
      7782900, null, null, null, 'manual', 'manual', '{}'::jsonb, null, null, null,
      '91000000-0000-4000-8000-000000000001'
    );
    if v_workflow_quote.quote_id is null
      or v_workflow_quote.proposal_id is not null
      or v_workflow_quote.negotiation_stage is distinct from 'novo_lead'
      or v_workflow_retry.quote_id is distinct from v_workflow_quote.quote_id then
      raise exception 'outside-table quote created a proposal, changed stage or was not idempotent';
    end if;

    select * into v_workflow_quote from public.save_quote_and_proposal(
      v_created.negociacao_id, current_date, 'ok', null,
      7782900, null, null, null, 'manual', 'manual', '{}'::jsonb, '{}'::jsonb,
      decode(repeat('42', 32), 'hex'), current_date + 7,
      '91000000-0000-4000-8000-000000000002'
    );
    if v_workflow_quote.proposal_id is null
      or v_workflow_quote.negotiation_stage is distinct from 'cotacao'
      or not exists (
        select 1 from public.negociacao_historico h
        where h.negociacao_id = v_created.negociacao_id
          and h.etapa_anterior = 'novo_lead' and h.nova_etapa = 'cotacao'
      ) then
      raise exception 'successful quote did not create a proposal and move the lead to quotation';
    end if;

    begin
      perform public.save_quote_and_proposal(
        v_created.negociacao_id, current_date, 'ok', null,
        7782900, null, null, null, 'manual', 'manual', '{}'::jsonb, '{}'::jsonb,
        decode(repeat('42', 32), 'hex'), current_date + 7,
        '91000000-0000-4000-8000-000000000003'
      );
      raise exception 'a duplicate proposal token unexpectedly succeeded';
    exception when unique_violation then
      null;
    end;
    if exists (
      select 1 from public.cotacoes c
      where c.idempotency_key = '91000000-0000-4000-8000-000000000003'
    ) then
      raise exception 'failed proposal left a persisted quote';
    end if;

    perform public.update_negotiation_stage(v_created.negociacao_id, 'em_negociacao');
    perform public.update_negotiation_stage(v_created.negociacao_id, 'venda');
    if not exists (
      select 1 from public.negociacoes n
      where n.id = v_created.negociacao_id and n.etapa = 'venda'
    ) then
      raise exception 'seller could not complete the manual workflow';
    end if;
    raise sqlstate 'PT001';
  exception when sqlstate 'PT001' then
    null;
  end;

  select * into v_reused
  from public.create_negotiation(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    null,
    null,
    null,
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    null,
    null,
    null,
    null,
    null,
    'ZZ'
  );
  if v_reused.cliente_id <> 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    or v_reused.veiculo_id <> 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' then
    raise exception 'RPC did not reuse the seller-owned client and vehicle';
  end if;

  select * into v_reused
  from public.create_negotiation_with_fipe(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    null, null, null,
    null, 'RPC-NEW-VEHICLE', 'moto', 'Marca Nova', 'Modelo Novo', 2022,
    'ZZ',
    7782900, null, null, null, 'manual', 'manual'
  );
  if not exists (
    select 1
    from public.negociacoes n
    where n.id = v_reused.negociacao_id
      and n.cliente_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
      and n.fipe_origem = 'manual'
      and n.fipe_provedor = 'manual'
      and n.valor_fipe_centavos = 7782900
      and n.fipe_codigo is null
      and n.fipe_referencia_codigo is null
  ) then
    raise exception 'RPC did not persist manual FIPE data with an existing client';
  end if;

  select * into v_reused
  from public.create_negotiation_with_fipe(
    null, 'RPC-NEW-CLIENT', '555', null,
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    null, null, null, null, null,
    'ZZ',
    4465600, '060001-6', '340', 'dezembro/2026',
    'parallelum', 'api'
  );
  if not exists (
    select 1
    from public.negociacoes n
    where n.id = v_reused.negociacao_id
      and n.cliente_id = v_reused.cliente_id
      and n.veiculo_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
      and n.fipe_origem = 'api'
      and n.fipe_provedor = 'parallelum'
      and n.valor_fipe_centavos = 4465600
      and n.fipe_codigo = '060001-6'
      and n.fipe_referencia_codigo = '340'
  ) then
    raise exception 'RPC did not persist FIPE data with a new client and existing vehicle';
  end if;

  begin
    perform * from public.create_negotiation(
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      null, null, null,
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      null, null, null, null, null,
      'ZZ'
    );
    raise exception 'RPC reused another seller client';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform * from public.create_negotiation(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      null, null, null,
      'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
      null, null, null, null, null,
      'ZZ'
    );
    raise exception 'RPC reused another seller vehicle';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform * from public.create_negotiation(
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'Ambiguous Client', null, null,
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      null, null, null, null, null,
      'ZZ'
    );
    raise exception 'RPC accepted both an existing and a new client';
  exception when sqlstate '22023' then
    null;
  end;
  begin
    perform * from public.create_negotiation(
      null, null, '555', null,
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      null, null, null, null, null,
      'ZZ'
    );
    raise exception 'RPC accepted a client with no required name';
  exception when sqlstate '22023' then
    null;
  end;
  begin
    perform * from public.create_negotiation(
      null, 'Invalid UF Client', '555', null,
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      null, null, null, null, null,
      'z'
    );
    raise exception 'RPC accepted an invalid UF';
  exception when sqlstate '22023' then
    null;
  end;
  begin
    perform * from public.create_negotiation(
      null, 'Unmapped UF Client', '555', null,
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      null, null, null, null, null,
      'XX'
    );
    raise exception 'RPC accepted a UF without regional mapping';
  exception when sqlstate '22023' then
    null;
  end;
  begin
    perform * from public.create_negotiation(
      null, 'Uncovered Regional Client', '555', null,
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      null, null, null, null, null,
      'YY'
    );
    raise exception 'RPC accepted a base that does not cover the regional';
  exception when check_violation then
    null;
  end;

  perform pg_catalog.set_config('app.security_test_fail_negotiation', 'on', true);
  begin
    perform * from public.create_negotiation_with_fipe(
      null,
      'Rollback Client',
      '444',
      null,
      null,
      'ROLLBACK-VEHICLE',
      'carro',
      'Rollback',
      'Vehicle',
      2021,
      'ZZ',
      100000,
      null,
      null,
      null,
      'manual',
      'manual'
    );
    raise exception 'rollback trigger did not abort negotiation creation';
  exception when sqlstate 'ZX001' then
    null;
  end;
  perform pg_catalog.set_config('app.security_test_fail_negotiation', 'off', true);
  if exists (
    select 1 from public.clientes
    where owner_id = '11111111-1111-4111-8111-111111111111'
      and nome = 'Rollback Client'
  ) or exists (
    select 1 from public.veiculos
    where owner_id = '11111111-1111-4111-8111-111111111111'
      and placa = 'ROLLBACK-VEHICLE'
  ) or exists (
    select 1
    from public.negociacoes n
    join public.clientes c on c.id = n.cliente_id
    join public.veiculos v on v.id = n.veiculo_id
    where n.owner_id = '11111111-1111-4111-8111-111111111111'
      and c.nome = 'Rollback Client'
      and v.placa = 'ROLLBACK-VEHICLE'
  ) then
    raise exception 'failed RPC left partial client, vehicle, or negotiation rows';
  end if;

  begin
    insert into public.cotacoes (
      negociacao_id, owner_id, responsavel_id, data_cotacao,
      resultado_status, valor_fipe_centavos, fipe_origem, snapshot
    ) values (
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      '11111111-1111-4111-8111-111111111111',
      '11111111-1111-4111-8111-111111111111',
      current_date, 'ok', 100000, 'manual', '{"status":"forged"}'
    );
    raise exception 'authenticated inserted a quote directly';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.propostas (
      cotacao_id, owner_id, token_hash, public_snapshot, valida_ate
    ) values (
      '99999999-9999-4999-8999-999999999999',
      '11111111-1111-4111-8111-111111111111',
      extensions.digest(convert_to('seller-insert-token', 'UTF8'), 'sha256'),
      '{"cliente":{"nome":"Forged"}}', current_date + 7
    );
    raise exception 'authenticated inserted a proposal directly';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

reset role;
select extensions.ok(true, 'Seller isolation, profile updates, and trusted-only quote creation');
set local role anon;

do $$
declare
  v_proposal jsonb;
begin
  begin
    perform 1 from public.cotacoes;
    raise exception 'anon directly selected cotacoes';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform 1 from public.propostas;
    raise exception 'anon directly selected propostas';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.cotacoes (
      negociacao_id, owner_id, responsavel_id, data_cotacao,
      resultado_status, valor_fipe_centavos, fipe_origem, snapshot
    ) values (
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      '11111111-1111-4111-8111-111111111111',
      '11111111-1111-4111-8111-111111111111',
      current_date, 'ok', 100000, 'manual', '{"status":"anon"}'
    );
    raise exception 'anon inserted a quote directly';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.propostas (
      cotacao_id, owner_id, token_hash, public_snapshot, valida_ate
    ) values (
      '99999999-9999-4999-8999-999999999999',
      '11111111-1111-4111-8111-111111111111',
      extensions.digest(convert_to('anon-insert-token', 'UTF8'), 'sha256'),
      '{"cliente":{"nome":"Anon"}}', current_date + 7
    );
    raise exception 'anon inserted a proposal directly';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.admin_set_profile_base(
      '11111111-1111-4111-8111-111111111111',
      'security-test-base'
    );
    raise exception 'anon executed the profile base RPC';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform * from public.create_negotiation(
      null, 'Anon Client', '111', null,
      null, null, 'carro', 'Anon', 'Vehicle', 2020,
      'ZZ'
    );
    raise exception 'anon executed the negotiation RPC';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.negociacoes (
      owner_id, cliente_id, veiculo_id, base_id, uf_circulacao, etapa
    ) values (
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      'security-test-base', 'ZZ', 'novo_lead'
    );
    raise exception 'anon inserted a negotiation directly';
  exception when insufficient_privilege then
    null;
  end;

  v_proposal := public.open_public_proposal('rls-valid-token-a');
  if v_proposal -> 'snapshot' is distinct from
      '{"cliente":{"nome":"Cliente A"},"veiculo":{"marca":"Marca A"},"planos":[]}'::jsonb then
    raise exception 'valid token did not return the corresponding public snapshot';
  end if;
  if (select count(*) from jsonb_object_keys(v_proposal)) <> 2
    or v_proposal ? 'proposta_id'
    or v_proposal ? 'owner_id'
    or v_proposal ? 'cotacao_id'
    or v_proposal ? 'token_hash' then
    raise exception 'public proposal exposed internal fields';
  end if;
  if public.open_public_proposal('unknown-token') is not null
    or public.open_public_proposal('not-the-token') is not null
    or public.open_public_proposal('rls-expired-token') is not null
    or public.open_public_proposal('rls-revoked-token') is not null then
    raise exception 'invalid, expired, or revoked token returned a proposal';
  end if;
end;
$$;

reset role;
select extensions.ok(true, 'Anonymous proposal token access is scoped and expires');
set local role authenticated;
select set_config('request.jwt.claim.sub', '33333333-3333-4333-8333-333333333333', true);

do $$
declare
  v_rows bigint;
begin
  if not public.is_administrador() then
    raise exception 'administrator role was not recognized';
  end if;
  if (select count(*) from public.clientes
      where owner_id in (
        '11111111-1111-4111-8111-111111111111',
        '22222222-2222-4222-8222-222222222222'
      )) <> 4
    or (select count(*) from public.veiculos
        where owner_id in (
          '11111111-1111-4111-8111-111111111111',
          '22222222-2222-4222-8222-222222222222'
        )) <> 4
    or (select count(*) from public.negociacoes
        where owner_id in (
          '11111111-1111-4111-8111-111111111111',
          '22222222-2222-4222-8222-222222222222'
        )) <> 6
    or (select count(*) from public.cotacoes
        where owner_id in (
          '11111111-1111-4111-8111-111111111111',
          '22222222-2222-4222-8222-222222222222'
        )) <> 4
    or (select count(*) from public.propostas
        where owner_id in (
          '11111111-1111-4111-8111-111111111111',
          '22222222-2222-4222-8222-222222222222'
        )) <> 4
    or (select count(*) from public.profiles
        where id in (
          '11111111-1111-4111-8111-111111111111',
          '22222222-2222-4222-8222-222222222222',
          '33333333-3333-4333-8333-333333333333'
        )) <> 3 then
    raise exception 'administrator cannot read all operational records';
  end if;

  update public.clientes set email = 'admin-updated@example.test'
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'administrator could not update another user client';
  end if;

  if (select base_id from public.profiles
      where id = '11111111-1111-4111-8111-111111111111')
      is distinct from 'security-test-base'
    or (select role from public.profiles
        where id = '11111111-1111-4111-8111-111111111111')
        is distinct from 'vendedor'::public.profile_role then
    raise exception 'administrator base assignment did not preserve the seller role';
  end if;

  begin
    update public.profiles
    set base_id = 'security-test-base-b'
    where id = '11111111-1111-4111-8111-111111111111';
    raise exception 'administrator directly updated profile base';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.admin_set_profile_base(
      '99999999-9999-4999-8999-999999999999',
      'security-test-base'
    );
    raise exception 'administrator assigned a base to a missing profile';
  exception when sqlstate '22023' then
    null;
  end;
  begin
    perform public.admin_set_profile_base(
      '11111111-1111-4111-8111-111111111111',
      'missing-security-base'
    );
    raise exception 'administrator assigned a missing base';
  exception when sqlstate '22023' then
    null;
  end;

  perform public.admin_set_profile_base(
    '22222222-2222-4222-8222-222222222222',
    'security-test-base-b'
  );
  if (select base_id from public.profiles
      where id = '22222222-2222-4222-8222-222222222222')
      is distinct from 'security-test-base-b'
    or (select role from public.profiles
        where id = '22222222-2222-4222-8222-222222222222')
        is distinct from 'vendedor'::public.profile_role then
    raise exception 'administrator assignment changed the role or missed its base';
  end if;
  perform public.admin_set_profile_base(
    '22222222-2222-4222-8222-222222222222',
    null
  );

  update public.negociacoes
  set base_id = 'security-test-base-b'
  where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'administrator could not change negotiation base';
  end if;
  update public.negociacoes
  set base_id = 'security-test-base'
  where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';

  begin
    insert into public.cotacoes (
      negociacao_id, owner_id, responsavel_id, data_cotacao,
      resultado_status, valor_fipe_centavos, fipe_origem, snapshot
    ) values (
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      '11111111-1111-4111-8111-111111111111',
      '33333333-3333-4333-8333-333333333333',
      current_date, 'ok', 100000, 'manual', '{"status":"admin"}'
    );
    raise exception 'administrator inserted a quote directly';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.propostas (
      cotacao_id, owner_id, token_hash, public_snapshot, valida_ate
    ) values (
      '99999999-9999-4999-8999-999999999999',
      '11111111-1111-4111-8111-111111111111',
      extensions.digest(convert_to('admin-insert-token', 'UTF8'), 'sha256'),
      '{"cliente":{"nome":"Admin"}}', current_date + 7
    );
    raise exception 'administrator inserted a proposal directly';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

reset role;
select extensions.ok(true, 'Administrator retains cross-seller read and update access');

set local role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);

do $$
begin
  if (select base_id from public.profiles
      where id = '22222222-2222-4222-8222-222222222222') is not null then
    raise exception 'seller unexpectedly has a base after admin cleared it';
  end if;
  begin
    perform * from public.create_negotiation(
      null, 'Unassigned Seller Client', '222', null,
      null, null, 'carro', 'No', 'Base', 2020,
      'ZZ'
    );
    raise exception 'seller without a base created a negotiation';
  exception when check_violation then
    null;
  end;
  begin
    update public.profiles
    set base_id = 'security-test-base'
    where id = '22222222-2222-4222-8222-222222222222';
    raise exception 'seller assigned own profile base';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

reset role;
select extensions.ok(true, 'Seller without an assigned base cannot create a negotiation');
set local role service_role;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"service_role"}', true);

do $$
declare
  v_rows bigint;
begin
  update public.profiles
  set nome = 'Service role contact update'
  where id = '11111111-1111-4111-8111-111111111111';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'service_role lost its intended profile contact update';
  end if;
  begin
    update public.profiles
    set base_id = 'security-test-base-b'
    where id = '11111111-1111-4111-8111-111111111111';
    raise exception 'service_role changed a profile base';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.negociacoes (
      owner_id, cliente_id, veiculo_id, base_id, uf_circulacao, etapa
    ) values (
      '11111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      'security-test-base', 'ZZ', 'novo_lead'
    );
    raise exception 'service_role inserted a negotiation directly';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.negociacoes
    set base_id = 'security-test-base-b'
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    raise exception 'service_role changed negotiation base';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.admin_set_profile_base(
      '11111111-1111-4111-8111-111111111111',
      'security-test-base-b'
    );
    raise exception 'service_role executed the administrator RPC';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform * from public.create_negotiation(
      null, 'Service Client', '333', null,
      null, null, 'carro', 'Service', 'Vehicle', 2020,
      'ZZ'
    );
    raise exception 'service_role executed the negotiation RPC';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;

insert into public.cotacoes (
  id, negociacao_id, owner_id, responsavel_id, data_cotacao,
  resultado_status, valor_fipe_centavos, fipe_origem, snapshot
)
values (
  '77777777-7777-4777-8777-777777777777',
  'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  current_date, 'ok', 100000, 'manual', '{"status":"server-created"}'
);

insert into public.propostas (cotacao_id, owner_id, token_hash, public_snapshot, valida_ate)
values (
  '77777777-7777-4777-8777-777777777777',
  '11111111-1111-4111-8111-111111111111',
  extensions.digest(convert_to('service-role-token', 'UTF8'), 'sha256'),
  '{"cliente":{"nome":"Server-created"},"veiculo":{},"planos":[]}',
  current_date + 7
);

do $$
begin
  begin
    update public.cotacoes
    set snapshot = '{"status":"mutated"}'
    where id = '77777777-7777-4777-8777-777777777777';
    raise exception 'service_role changed an immutable quote snapshot';
  exception when sqlstate '55000' then
    null;
  end;
  begin
    delete from public.cotacoes
    where id = '77777777-7777-4777-8777-777777777777';
    raise exception 'service_role deleted an immutable quote snapshot';
  exception when sqlstate '55000' then
    null;
  end;
end;
$$;

reset role;
select extensions.ok(true, 'service_role creates records while quote snapshots remain immutable');
select * from extensions.finish();
rollback;

select 'security RLS checks passed; all fixtures rolled back' as result;
