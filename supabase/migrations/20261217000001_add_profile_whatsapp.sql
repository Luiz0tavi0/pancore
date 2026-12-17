alter table public.profiles
  add column if not exists whatsapp text;

alter table public.profiles
  drop constraint if exists profiles_whatsapp_check;

alter table public.profiles
  add constraint profiles_whatsapp_check
  check (whatsapp is null or btrim(whatsapp) <> '');

create or replace function public.create_profile_for_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nome, whatsapp)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), nullif(new.email, ''), 'Usuário'),
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'whatsapp'), ''),
      nullif(btrim(new.phone), '')
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke update on table public.profiles from public, anon, authenticated;
grant update (nome, whatsapp) on public.profiles to authenticated;
