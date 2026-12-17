\set ON_ERROR_STOP on

begin;

create table public.security_default_privileges_probe (
  id bigint generated always as identity primary key
);

do $$
declare
  v_table record;
begin
  for v_table in
    select c.oid, c.relname
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
  loop
    if has_table_privilege('anon', v_table.oid, 'TRUNCATE') then
      raise exception 'anon has TRUNCATE on public.%', v_table.relname;
    end if;
    if has_table_privilege('authenticated', v_table.oid, 'TRUNCATE') then
      raise exception 'authenticated has TRUNCATE on public.%', v_table.relname;
    end if;
  end loop;

  if has_table_privilege('service_role', 'public.profiles', 'TRUNCATE') is not true
    or has_table_privilege('service_role', 'public.security_default_privileges_probe', 'TRUNCATE') is not true then
    raise exception 'service_role lost TRUNCATE privileges';
  end if;
  if has_table_privilege('service_role', 'public.security_default_privileges_probe', 'INSERT') is not true
    or has_table_privilege('service_role', 'public.security_default_privileges_probe', 'SELECT') is not true
    or has_table_privilege('service_role', 'public.security_default_privileges_probe', 'UPDATE') is not true
    or has_table_privilege('service_role', 'public.security_default_privileges_probe', 'DELETE') is not true then
    raise exception 'service_role lost default table privileges';
  end if;
  if has_sequence_privilege('service_role', 'public.security_default_privileges_probe_id_seq', 'USAGE') is not true
    or has_sequence_privilege('service_role', 'public.security_default_privileges_probe_id_seq', 'SELECT') is not true then
    raise exception 'service_role lost default sequence privileges';
  end if;
  if has_table_privilege('service_role', 'public.cotacoes', 'INSERT') is not true
    or has_table_privilege('service_role', 'public.cotacoes', 'SELECT') is not true
    or has_table_privilege('service_role', 'public.cotacoes', 'UPDATE') is not true
    or has_table_privilege('service_role', 'public.cotacoes', 'DELETE') is not true then
    raise exception 'service_role lost existing quote table privileges';
  end if;

  if has_table_privilege('authenticated', 'public.profiles', 'UPDATE') then
    raise exception 'authenticated has table-level UPDATE on profiles';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'nome', 'UPDATE') is not true
    or has_column_privilege('authenticated', 'public.profiles', 'whatsapp', 'UPDATE') is not true
    or has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE') then
    raise exception 'profiles column-level UPDATE privileges are incorrect';
  end if;
  if has_table_privilege('anon', 'public.cotacoes', 'SELECT')
    or has_table_privilege('anon', 'public.propostas', 'SELECT') then
    raise exception 'anon can directly read quotes or proposals';
  end if;
end;
$$;

insert into public.regionais (id, nome)
values ('security-test-regional', 'Security test regional');
insert into public.regional_ufs (uf, regional_id)
values ('ZZ', 'security-test-regional');
insert into public.bases (id, nome, publico)
values ('security-test-base', 'Security test base', 'interno');
insert into public.base_regionais (base_id, regional_id)
values ('security-test-base', 'security-test-regional');

insert into auth.users (id, email, raw_user_meta_data)
values
  ('11111111-1111-4111-8111-111111111111', 'rls-seller-a@example.test', '{"role":"administrador"}'),
  ('22222222-2222-4222-8222-222222222222', 'rls-seller-b@example.test', '{"role":"administrador"}');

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
    raise exception 'new auth users did not receive the safe vendedor role';
  end if;
end;
$$;

update public.profiles
set role = 'administrador'
where id = '22222222-2222-4222-8222-222222222222';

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
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', '11111111-1111-4111-8111-111111111111',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    'security-test-base', 'ZZ', 'cotacao'),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', '22222222-2222-4222-8222-222222222222',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    'security-test-base', 'ZZ', 'cotacao');
insert into public.cotacoes (id, negociacao_id, owner_id, responsavel_id, data_cotacao, resultado_status, valor_fipe_centavos, fipe_origem, snapshot)
values (
  '99999999-9999-4999-8999-999999999999',
  'ffffffff-ffff-4fff-8fff-ffffffffffff',
  '22222222-2222-4222-8222-222222222222',
  '22222222-2222-4222-8222-222222222222',
  current_date,
  'ok',
  100000,
  'manual',
  '{"status":"ok"}'
);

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
    or (select count(*) from public.cotacoes) <> 0
    or (select count(*) from public.propostas) <> 0
    or (select count(*) from public.profiles) <> 1 then
    raise exception 'seller can read another user''s records';
  end if;

  begin
    update public.profiles set role = 'administrador'
    where id = '11111111-1111-4111-8111-111111111111';
    raise exception 'seller changed own role';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.profiles set role = 'administrador'
    where id = '22222222-2222-4222-8222-222222222222';
    raise exception 'seller changed another user role';
  exception when insufficient_privilege then
    null;
  end;

  update public.profiles set nome = 'Seller A renamed'
  where id = '11111111-1111-4111-8111-111111111111';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'seller could not update own profile name';
  end if;
  update public.profiles set whatsapp = '+5511999999999'
  where id = '11111111-1111-4111-8111-111111111111';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'seller could not update own whatsapp';
  end if;
  update public.profiles set nome = 'Unauthorized name'
  where id = '22222222-2222-4222-8222-222222222222';
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then
    raise exception 'seller updated another user profile';
  end if;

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
    update public.negociacoes
    set cliente_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    raise exception 'seller linked own negotiation to another user client';
  exception when insufficient_privilege then
    null;
  end;
  update public.negociacoes set etapa = 'em_negociacao'
  where id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'seller could not update own negotiation';
  end if;

  begin
    insert into public.cotacoes (
      id, negociacao_id, owner_id, responsavel_id, data_cotacao,
      resultado_status, valor_fipe_centavos, fipe_origem, snapshot
    ) values (
      '88888888-8888-4888-8888-888888888888',
      'ffffffff-ffff-4fff-8fff-ffffffffffff',
      '11111111-1111-4111-8111-111111111111',
      '11111111-1111-4111-8111-111111111111',
      current_date, 'ok', 100000, 'manual', '{"status":"ok"}'
    );
    raise exception 'seller inserted quote for another user negotiation';
  exception when insufficient_privilege then
    null;
  end;

  insert into public.cotacoes (
    id, negociacao_id, owner_id, responsavel_id, data_cotacao,
    resultado_status, valor_fipe_centavos, fipe_origem, snapshot
  ) values (
    '88888888-8888-4888-8888-888888888888',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    current_date, 'ok', 100000, 'manual', '{"status":"ok"}'
  );

  begin
    insert into public.propostas (cotacao_id, owner_id, token_hash, public_snapshot, valida_ate)
    values (
      '99999999-9999-4999-8999-999999999999',
      '11111111-1111-4111-8111-111111111111',
      decode('0000000000000000000000000000000000000000000000000000000000000000', 'hex'),
      '{"public":true}',
      current_date + 7
    );
    raise exception 'seller inserted proposal for another user quote';
  exception when insufficient_privilege then
    null;
  end;

  insert into public.propostas (cotacao_id, owner_id, token_hash, public_snapshot, valida_ate)
  values (
    '88888888-8888-4888-8888-888888888888',
    '11111111-1111-4111-8111-111111111111',
    decode('0c97436058c10a9cb9dd8cc1ee5080e765e7d4963d3121591c8a6ad01cf83bf5', 'hex'),
    '{"public":true,"label":"seller-a"}',
    current_date + 7
  );
end;
$$;

reset role;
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

  v_proposal := public.open_public_proposal('seller-a-public-token');
  if v_proposal -> 'snapshot' ->> 'label' is distinct from 'seller-a'
    or (select count(*) from jsonb_object_keys(v_proposal)) <> 3 then
    raise exception 'public proposal did not return only its scoped snapshot';
  end if;
  if public.open_public_proposal('unknown-token') is not null then
    raise exception 'unknown token returned a proposal';
  end if;
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);

do $$
declare
  v_rows bigint;
begin
  if not public.is_administrador() then
    raise exception 'administrator role was not recognized';
  end if;
  if (select count(*) from public.clientes) <> 2
    or (select count(*) from public.cotacoes) <> 2 then
    raise exception 'administrator cannot read all operational records';
  end if;

  update public.clientes set email = 'admin-updated@example.test'
  where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception 'administrator could not update another user client';
  end if;

  insert into public.cotacoes (
    id, negociacao_id, owner_id, responsavel_id, data_cotacao,
    resultado_status, valor_fipe_centavos, fipe_origem, snapshot
  ) values (
    '77777777-7777-4777-8777-777777777777',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    current_date, 'ok', 100000, 'manual', '{"status":"ok"}'
  );

  insert into public.propostas (cotacao_id, owner_id, token_hash, public_snapshot, valida_ate)
  values (
    '77777777-7777-4777-8777-777777777777',
    '11111111-1111-4111-8111-111111111111',
    decode('a87be78ed3fa78560dcde8a86026431b06f2bf6c11227c7a7f14541654d7fd4b', 'hex'),
    '{"public":true,"label":"admin-created"}',
    current_date + 7
  );
end;
$$;

reset role;
rollback;

select 'security RLS checks passed; all fixtures rolled back' as result;



-- =========================================================
-- SEGURANÇA: impedir INSERT direto de cotações e propostas
-- =========================================================

-- Remove permissões de INSERT dos usuários da aplicação.
REVOKE INSERT ON TABLE public.cotacoes
FROM PUBLIC, anon, authenticated;

REVOKE INSERT ON TABLE public.propostas
FROM PUBLIC, anon, authenticated;

-- Remove as policies de INSERT anteriores.
-- service_role continuará operando normalmente por bypassrls.
DROP POLICY IF EXISTS cotacoes_insert ON public.cotacoes;
DROP POLICY IF EXISTS propostas_insert ON public.propostas;

-- Garantir que não existam permissões de INSERT por coluna.
DO $$
DECLARE
  v_table text;
  v_column record;
BEGIN
  FOREACH v_table IN ARRAY ARRAY['cotacoes', 'propostas']
  LOOP
    FOR v_column IN
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = v_table
    LOOP
      EXECUTE format(
        'REVOKE INSERT (%I) ON TABLE public.%I FROM PUBLIC, anon, authenticated',
        v_column.column_name,
        v_table
      );
    END LOOP;
  END LOOP;
END;
$$;

-- Verificação das permissões.
DO $$
BEGIN
  IF has_table_privilege('authenticated', 'public.cotacoes', 'INSERT') THEN
    RAISE EXCEPTION 'ERRO: authenticated ainda pode inserir cotacoes';
  END IF;

  IF has_table_privilege('authenticated', 'public.propostas', 'INSERT') THEN
    RAISE EXCEPTION 'ERRO: authenticated ainda pode inserir propostas';
  END IF;

  IF has_table_privilege('anon', 'public.cotacoes', 'INSERT') THEN
    RAISE EXCEPTION 'ERRO: anon ainda pode inserir cotacoes';
  END IF;

  IF has_table_privilege('anon', 'public.propostas', 'INSERT') THEN
    RAISE EXCEPTION 'ERRO: anon ainda pode inserir propostas';
  END IF;

  IF NOT has_table_privilege('service_role', 'public.cotacoes', 'INSERT') THEN
    RAISE EXCEPTION 'ERRO: service_role perdeu INSERT em cotacoes';
  END IF;

  IF NOT has_table_privilege('service_role', 'public.propostas', 'INSERT') THEN
    RAISE EXCEPTION 'ERRO: service_role perdeu INSERT em propostas';
  END IF;
END;
$$;
