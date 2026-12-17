begin;

revoke truncate on all tables in schema public from anon, authenticated, public;

alter default privileges for role postgres
  revoke truncate on tables from anon, authenticated, public;
alter default privileges for role postgres in schema public
  revoke truncate on tables from anon, authenticated, public;
alter default privileges for role postgres in schema public
  grant all on tables to service_role;
alter default privileges for role postgres in schema public
  grant usage, select on sequences to service_role;

revoke update on table public.profiles from public, anon, authenticated;
grant update (nome) on table public.profiles to authenticated;

revoke select on table public.cotacoes, public.propostas from public, anon;
grant insert on table public.cotacoes, public.propostas to authenticated;

drop policy cotacoes_insert on public.cotacoes;
create policy cotacoes_insert
  on public.cotacoes for insert to authenticated
  with check (
    (owner_id = auth.uid() or public.is_administrador())
    and exists (
      select 1
      from public.negociacoes n
      where n.id = public.cotacoes.negociacao_id
        and n.owner_id = public.cotacoes.owner_id
        and (n.owner_id = auth.uid() or public.is_administrador())
    )
  );

drop policy propostas_insert on public.propostas;
create policy propostas_insert
  on public.propostas for insert to authenticated
  with check (
    (owner_id = auth.uid() or public.is_administrador())
    and exists (
      select 1
      from public.cotacoes c
      join public.negociacoes n on n.id = c.negociacao_id
      where c.id = public.propostas.cotacao_id
        and c.owner_id = n.owner_id
        and public.propostas.owner_id = c.owner_id
        and (n.owner_id = auth.uid() or public.is_administrador())
    )
  );

drop policy negociacoes_insert on public.negociacoes;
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

drop policy negociacoes_update on public.negociacoes;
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

commit;
