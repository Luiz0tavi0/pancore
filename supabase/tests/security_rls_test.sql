\set ON_ERROR_STOP on

begin;

create extension if not exists pgtap with schema extensions;
select extensions.plan(6);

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
    or not has_function_privilege('service_role', 'public.import_commercial_data(jsonb, text)', 'EXECUTE') then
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
        'create_profile_for_new_auth_user'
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
end;
$$;
select extensions.ok(true, 'Effective privileges, defaults, sequences, and function grants');

insert into public.regionais (id, nome)
values ('security-test-regional', 'Security test regional');
insert into public.regional_ufs (uf, regional_id)
values ('ZZ', 'security-test-regional');
insert into public.bases (id, nome, publico)
values ('security-test-base', 'Security test base', 'interno');
insert into public.base_regionais (base_id, regional_id)
values ('security-test-base', 'security-test-regional');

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

set local role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);

do $$
declare
  v_rows bigint;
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

  update public.negociacoes set etapa = 'em_negociacao'
  where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller updated another user negotiation';
  end if;
  delete from public.negociacoes where id = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller deleted another user negotiation';
  end if;
  update public.cotacoes set snapshot = '{"status":"unauthorized"}'
  where id = '99999999-9999-4999-8999-999999999998';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller updated another user quote';
  end if;
  delete from public.cotacoes
  where id = '99999999-9999-4999-8999-999999999998';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller deleted another user quote';
  end if;
  update public.propostas set public_snapshot = '{"unauthorized":true}'
  where cotacao_id = '99999999-9999-4999-8999-999999999998';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller updated another user proposal';
  end if;
  delete from public.propostas
  where cotacao_id = '99999999-9999-4999-8999-999999999998';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller deleted another user proposal';
  end if;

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
  if (select count(*) from public.clientes) <> 2
    or (select count(*) from public.veiculos) <> 2
    or (select count(*) from public.negociacoes) <> 2
    or (select count(*) from public.cotacoes) <> 4
    or (select count(*) from public.propostas) <> 4
    or (select count(*) from public.profiles) <> 3 then
    raise exception 'administrator cannot read all operational records';
  end if;

  update public.clientes set email = 'admin-updated@example.test'
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'administrator could not update another user client';
  end if;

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
set local role service_role;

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
