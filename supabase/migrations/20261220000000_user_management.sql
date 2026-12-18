-- ============================================================
-- Pancore - Gestão de Usuários (somente administradores)
-- Migration: 20261220000000_user_management.sql
--
-- Regras:
-- - Admin não edita nem exclui a própria conta.
-- - Admin não altera o papel de outro admin.
-- - O chamador é sempre admin e nunca é o alvo, então sempre resta ao
--   menos um admin: não há como zerar os administradores por aqui.
-- - Base do perfil: use admin_set_profile_base (aceita null e a própria conta).
-- ============================================================

create or replace function public.list_all_users()
returns table (
  id uuid,
  nome text,
  role public.profile_role,
  whatsapp text,
  base_id text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_administrador() then
    raise exception 'Acesso negado. Apenas administradores podem listar usuários.'
      using errcode = '42501';
  end if;

  return query
  select p.id, p.nome, p.role, p.whatsapp, p.base_id, p.created_at, p.updated_at
  from public.profiles p
  order by p.role, p.nome;
end;
$$;

-- Cria o usuário em auth.users + auth.identities (necessário para login por
-- e-mail/senha). O trigger on_auth_user_created cria o perfil.
create or replace function public.admin_create_user_secure(
  p_email text,
  p_password text,
  p_nome text,
  p_role public.profile_role,
  p_base_id text default null,
  p_whatsapp text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := gen_random_uuid();
  v_email text := lower(btrim(p_email));
begin
  if not public.is_administrador() then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;

  if v_email is null or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'E-mail inválido.' using errcode = '22023';
  end if;

  if length(coalesce(p_password, '')) < 8 then
    raise exception 'A senha precisa ter ao menos 8 caracteres.' using errcode = '22023';
  end if;

  if nullif(btrim(p_nome), '') is null then
    raise exception 'Nome é obrigatório.' using errcode = '22023';
  end if;

  if p_base_id is not null
    and not exists (select 1 from public.bases b where b.id = p_base_id) then
    raise exception 'Base inexistente.' using errcode = '22023';
  end if;

  if exists (select 1 from auth.users u where lower(u.email) = v_email) then
    raise exception 'Já existe um usuário com este e-mail.' using errcode = '23505';
  end if;

  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  values (
    v_user_id, '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    now(), now(), now(),
    '{"provider": "email", "providers": ["email"]}'::jsonb,
    jsonb_build_object('name', btrim(p_nome), 'whatsapp', p_whatsapp),
    '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, provider, identity_data,
    last_sign_in_at, created_at, updated_at
  )
  values (
    gen_random_uuid(), v_user_id, v_user_id::text, 'email',
    jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true),
    now(), now(), now()
  );

  update public.profiles
  set role = coalesce(p_role, 'vendedor'),
      base_id = p_base_id,
      updated_at = now()
  where id = v_user_id;

  return v_user_id;
end;
$$;

create or replace function public.admin_update_user(
  p_target_user_id uuid,
  p_nome text default null,
  p_whatsapp text default null,
  p_role public.profile_role default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target_role public.profile_role;
begin
  if not public.is_administrador() then
    raise exception 'Acesso negado. Apenas administradores podem atualizar usuários.'
      using errcode = '42501';
  end if;

  if p_target_user_id = auth.uid() then
    raise exception 'Não é permitido editar a própria conta administrativa.'
      using errcode = '42501';
  end if;

  select p.role into v_target_role
  from public.profiles p
  where p.id = p_target_user_id;

  if not found then
    raise exception 'Usuário não encontrado.' using errcode = '22023';
  end if;

  if v_target_role = 'administrador'
    and p_role is not null
    and p_role <> v_target_role then
    raise exception 'Não é permitido alterar o papel de outro administrador.'
      using errcode = '42501';
  end if;

  update public.profiles
  set nome = coalesce(nullif(btrim(p_nome), ''), nome),
      whatsapp = coalesce(nullif(btrim(p_whatsapp), ''), whatsapp),
      role = coalesce(p_role, role),
      updated_at = now()
  where id = p_target_user_id;

  return true;
end;
$$;

-- Exclui de auth.users (o perfil sai por cascata). Apagar só o perfil
-- deixaria uma conta de login órfã.
create or replace function public.admin_delete_user(
  p_target_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_administrador() then
    raise exception 'Acesso negado. Apenas administradores podem excluir usuários.'
      using errcode = '42501';
  end if;

  if p_target_user_id = auth.uid() then
    raise exception 'Autoexclusão não é permitida.' using errcode = '42501';
  end if;

  if not exists (select 1 from public.profiles p where p.id = p_target_user_id) then
    raise exception 'Usuário não encontrado.' using errcode = '22023';
  end if;

  if exists (select 1 from public.clientes where owner_id = p_target_user_id)
    or exists (select 1 from public.veiculos where owner_id = p_target_user_id)
    or exists (select 1 from public.negociacoes where owner_id = p_target_user_id)
    or exists (select 1 from public.cotacoes
               where owner_id = p_target_user_id or responsavel_id = p_target_user_id)
    or exists (select 1 from public.propostas where owner_id = p_target_user_id)
    or exists (select 1 from public.negociacao_historico where usuario_id = p_target_user_id) then
    raise exception 'Não é possível excluir usuário com dados associados.'
      using errcode = '23503';
  end if;

  delete from auth.users where id = p_target_user_id;
  return true;
end;
$$;

-- Permissões: só authenticated executa (a checagem de admin é interna).
revoke all on function public.list_all_users()
  from public, anon, authenticated, service_role;
revoke all on function public.admin_create_user_secure(text, text, text, public.profile_role, text, text)
  from public, anon, authenticated, service_role;
revoke all on function public.admin_update_user(uuid, text, text, public.profile_role)
  from public, anon, authenticated, service_role;
revoke all on function public.admin_delete_user(uuid)
  from public, anon, authenticated, service_role;

grant execute on function public.list_all_users() to authenticated;
grant execute on function public.admin_create_user_secure(text, text, text, public.profile_role, text, text) to authenticated;
grant execute on function public.admin_update_user(uuid, text, text, public.profile_role) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;