
-- =========================================================
-- PANCORE - USUÁRIOS DE TESTE
-- 1 administrador e 2 vendedores
-- Ambiente de desenvolvimento/teste
-- =========================================================

BEGIN;

-- ---------------------------------------------------------
-- 1. Criar usuários no Supabase Auth
-- ---------------------------------------------------------

INSERT INTO auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
VALUES
(
  '10000000-0000-4000-8000-000000000001',
  NULL,
  'authenticated',
  'authenticated',
  'admin@pancore.test',
  extensions.crypt('Admin@123456', extensions.gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"nome":"Administrador Pancore"}'::jsonb,
  NOW(),
  NOW()
),
(
  '10000000-0000-4000-8000-000000000002',
  NULL,
  'authenticated',
  'authenticated',
  'vendedor1@pancore.test',
  extensions.crypt('Vendedor@123456', extensions.gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"nome":"Carlos Silva"}'::jsonb,
  NOW(),
  NOW()
),
(
  '10000000-0000-4000-8000-000000000003',
  NULL,
  'authenticated',
  'authenticated',
  'vendedor2@pancore.test',
  extensions.crypt('Vendedor@123456', extensions.gen_salt('bf')),
  NOW(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"nome":"Mariana Santos"}'::jsonb,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  encrypted_password = EXCLUDED.encrypted_password,
  email_confirmed_at = EXCLUDED.email_confirmed_at,
  raw_user_meta_data = EXCLUDED.raw_user_meta_data,
  updated_at = NOW();

-- ---------------------------------------------------------
-- 2. Garantir os perfis vinculados aos usuários
-- ---------------------------------------------------------

INSERT INTO public.profiles (
  id,
  nome,
  role,
  whatsapp
)
VALUES
(
  '10000000-0000-4000-8000-000000000001',
  'Administrador Pancore',
  'administrador',
  '5511999990001'
),
(
  '10000000-0000-4000-8000-000000000002',
  'Carlos Silva',
  'vendedor',
  '5511999990002'
),
(
  '10000000-0000-4000-8000-000000000003',
  'Mariana Santos',
  'vendedor',
  '5511999990003'
)
ON CONFLICT (id) DO UPDATE SET
  nome = EXCLUDED.nome,
  role = EXCLUDED.role,
  whatsapp = EXCLUDED.whatsapp;

COMMIT;
