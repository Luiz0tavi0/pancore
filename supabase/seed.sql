-- ============================================================
-- PANCORE — SEED DE DESENVOLVIMENTO
-- 5 administradores, 10 vendedores, 8 bases e 5 regionais.
-- Senha padrão de todas as contas: senhaSegura123
-- EXCLUSIVAMENTE PARA DESENVOLVIMENTO E TESTES.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. REGIONAIS
-- ------------------------------------------------------------

insert into public.regionais (id, nome)
values
  ('sul', 'Sul'),
  ('sudeste', 'Sudeste'),
  ('centro_oeste', 'Centro-Oeste'),
  ('nordeste', 'Nordeste'),
  ('norte', 'Norte')
on conflict (id) do update
set nome = excluded.nome;

-- ------------------------------------------------------------
-- 2. UFs DAS REGIONAIS
-- ------------------------------------------------------------

insert into public.regional_ufs (regional_id, uf)
values
  ('sul', 'PR'),
  ('sul', 'RS'),
  ('sul', 'SC'),
  ('sudeste', 'ES'),
  ('sudeste', 'MG'),
  ('sudeste', 'RJ'),
  ('sudeste', 'SP'),
  ('centro_oeste', 'DF'),
  ('centro_oeste', 'GO'),
  ('centro_oeste', 'MS'),
  ('centro_oeste', 'MT'),
  ('nordeste', 'AL'),
  ('nordeste', 'BA'),
  ('nordeste', 'CE'),
  ('nordeste', 'MA'),
  ('nordeste', 'PB'),
  ('nordeste', 'PE'),
  ('nordeste', 'PI'),
  ('nordeste', 'RN'),
  ('nordeste', 'SE'),
  ('norte', 'AC'),
  ('norte', 'AM'),
  ('norte', 'AP'),
  ('norte', 'PA'),
  ('norte', 'RO'),
  ('norte', 'RR'),
  ('norte', 'TO')
on conflict do nothing;

-- ------------------------------------------------------------
-- 3. BASES
-- ------------------------------------------------------------

insert into public.bases (id, nome, publico)
values
  ('ligados-007', 'Ligados 007', 'externo'),
  ('ligados-009', 'Ligados 009', 'externo'),
  ('ligados-041', 'Ligados 041', 'externo'),
  ('ligados-071', 'Ligados 071', 'externo'),
  ('ligados-externos-geral', 'Ligados Externos Geral', 'externo'),
  ('ligados-internos', 'Ligados Internos', 'interno'),
  ('parceiros-a', 'Parceiros A', 'interno'),
  ('parceiros-b', 'Parceiros B', 'interno')
on conflict (id) do update
set
  nome = excluded.nome,
  publico = excluded.publico;

-- ------------------------------------------------------------
-- 4. RELAÇÃO BASE X REGIONAL
-- Todas as 8 bases atendem às 5 regionais.
-- ------------------------------------------------------------

insert into public.base_regionais (base_id, regional_id)
select b.id, r.id
from public.bases b
cross join public.regionais r
where b.id in (
  'ligados-007',
  'ligados-009',
  'ligados-041',
  'ligados-071',
  'ligados-externos-geral',
  'ligados-internos',
  'parceiros-a',
  'parceiros-b'
)
on conflict do nothing;

-- ------------------------------------------------------------
-- 5. USUÁRIOS DE TESTE
-- ------------------------------------------------------------

create temporary table seed_users (
  id uuid primary key,
  nome text not null,
  email text not null,
  senha text not null default 'senhaSegura123',
  role text not null,
  whatsapp text,
  base_id text not null
) on commit drop;

-- A senha é definida uma única vez no DEFAULT da coluna.
-- Todos os usuários receberão a mesma senha.

insert into seed_users
  (id, nome, email, role, whatsapp, base_id)
values

-- ADMINISTRADORES

(
  '10000000-0000-4000-8000-000000000001',
  'Administrador 01',
  'admin1@pancore.test',
  'administrador',
  null,
  'ligados-internos'
),
(
  '10000000-0000-4000-8000-000000000004',
  'Administrador 02',
  'admin2@pancore.test',
  'administrador',
  null,
  'parceiros-a'
),
(
  '10000000-0000-4000-8000-000000000005',
  'Administrador 03',
  'admin3@pancore.test',
  'administrador',
  null,
  'parceiros-b'
),
(
  '10000000-0000-4000-8000-000000000012',
  'Administrador 04',
  'admin4@pancore.test',
  'administrador',
  null,
  'ligados-007'
),
(
  '10000000-0000-4000-8000-000000000013',
  'Administrador 05',
  'admin5@pancore.test',
  'administrador',
  null,
  'ligados-009'
),

-- VENDEDORES

(
  '10000000-0000-4000-8000-000000000002',
  'Carlos Silva',
  'vendedor01@pancore.test',
  'vendedor',
  null,
  'ligados-007'
),
(
  '10000000-0000-4000-8000-000000000003',
  'Mariana Santos',
  'vendedor02@pancore.test',
  'vendedor',
  null,
  'ligados-009'
),
(
  '10000000-0000-4000-8000-000000000006',
  'João Oliveira',
  'vendedor03@pancore.test',
  'vendedor',
  null,
  'ligados-041'
),
(
  '10000000-0000-4000-8000-000000000007',
  'Ana Costa',
  'vendedor04@pancore.test',
  'vendedor',
  null,
  'ligados-071'
),
(
  '10000000-0000-4000-8000-000000000008',
  'Pedro Souza',
  'vendedor05@pancore.test',
  'vendedor',
  null,
  'ligados-externos-geral'
),
(
  '10000000-0000-4000-8000-000000000009',
  'Juliana Lima',
  'vendedor06@pancore.test',
  'vendedor',
  null,
  'ligados-internos'
),
(
  '10000000-0000-4000-8000-000000000010',
  'Lucas Ferreira',
  'vendedor07@pancore.test',
  'vendedor',
  null,
  'parceiros-a'
),
(
  '10000000-0000-4000-8000-000000000011',
  'Beatriz Almeida',
  'vendedor08@pancore.test',
  'vendedor',
  null,
  'parceiros-b'
),
(
  '10000000-0000-4000-8000-000000000014',
  'Rafael Martins',
  'vendedor09@pancore.test',
  'vendedor',
  null,
  'ligados-007'
),
(
  '10000000-0000-4000-8000-000000000015',
  'Camila Rodrigues',
  'vendedor10@pancore.test',
  'vendedor',
  null,
  'ligados-009'
);

-- ------------------------------------------------------------
-- 6. AUTH.USERS
-- Cria ou atualiza usuários autenticáveis pelo Supabase Auth.
-- O hash bcrypt é regenerado em cada execução.
-- ------------------------------------------------------------

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  is_sso_user,
  is_anonymous
)
select
  '00000000-0000-0000-0000-000000000000'::uuid,
  u.id,
  'authenticated',
  'authenticated',
  u.email,
  extensions.crypt(u.senha, extensions.gen_salt('bf')),
  now(),
  jsonb_build_object(
    'provider', 'email',
    'providers', jsonb_build_array('email')
  ),
  jsonb_build_object(
    'nome', u.nome,
    'role', u.role
  ),
  now(),
  now(),
  false,
  false
from seed_users u
on conflict (id) do update
set
  email = excluded.email,
  encrypted_password = excluded.encrypted_password,
  email_confirmed_at = excluded.email_confirmed_at,
  raw_app_meta_data = excluded.raw_app_meta_data,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = now();

-- ------------------------------------------------------------
-- 7. AUTH.IDENTITIES
-- Vincula cada usuário ao provedor de autenticação por e-mail.
-- ------------------------------------------------------------

insert into auth.identities (
  user_id,
  provider_id,
  identity_data,
  provider,
  last_sign_in_at,
  created_at,
  updated_at
)
select
  u.id,
  u.id::text,
  jsonb_build_object(
    'sub', u.id::text,
    'email', u.email,
    'email_verified', true
  ),
  'email',
  null,
  now(),
  now()
from seed_users u
on conflict (provider_id, provider) do update
set
  user_id = excluded.user_id,
  identity_data = excluded.identity_data,
  updated_at = now();

-- ------------------------------------------------------------
-- 8. PROFILES
-- ------------------------------------------------------------

insert into public.profiles (
  id, nome, role, whatsapp, base_id
)
select
  u.id,
  u.nome,
  u.role::public.profile_role,
  u.whatsapp,
  u.base_id
from seed_users u
on conflict (id) do update
set
  nome = excluded.nome,
  role = excluded.role,
  whatsapp = excluded.whatsapp,
  base_id = excluded.base_id;

-- ------------------------------------------------------------
-- 9. CONFERÊNCIA
-- ------------------------------------------------------------

do $$
declare
  total_admins integer;
  total_vendedores integer;
  total_bases integer;
  total_profiles integer;
  total_auth_users integer;
begin
  select count(*) into total_admins
  from public.profiles
  where role = 'administrador';

  select count(*) into total_vendedores
  from public.profiles
  where role = 'vendedor';

  select count(*) into total_bases
  from public.bases;

  select count(*) into total_profiles
  from public.profiles
  where base_id is not null;

  select count(*) into total_auth_users
  from auth.users
  where id in (select id from seed_users);

  raise notice 'Administradores: %', total_admins;
  raise notice 'Vendedores: %', total_vendedores;
  raise notice 'Bases cadastradas: %', total_bases;
  raise notice 'Perfis associados a bases: %', total_profiles;
  raise notice 'Usuários Auth do seed: %', total_auth_users;

  if (select count(*) from seed_users) <> 15 then
    raise exception 'Quantidade inesperada de usuários na seed.';
  end if;

  if total_auth_users <> 15 then
    raise exception 'Nem todos os usuários foram criados no Auth.';
  end if;
end;
$$;

-- Corrige campos textuais nulos dos usuários de teste
UPDATE auth.users
SET
  confirmation_token = COALESCE(confirmation_token, ''),
  email_change = COALESCE(email_change, ''),
  email_change_token_new = COALESCE(email_change_token_new, ''),
  recovery_token = COALESCE(recovery_token, '')
WHERE email LIKE '%@pancore.test';

commit;
