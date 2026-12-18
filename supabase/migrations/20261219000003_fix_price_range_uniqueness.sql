-- Corrige a unicidade das faixas de preço
-- A ordem deve ser única dentro de cada categoria da tabela, não apenas por tabela.
-- Alteração: UNIQUE (tabela_id, ordem) -> UNIQUE (tabela_id, categoria_id, ordem)

-- 1. Verificar se existem registros incompatíveis antes da aplicação
-- (mesma ordem repetida para diferentes categorias na mesma tabela)

do $$
declare
  v_incompat integer;
begin
  select count(*)
    into v_incompat
  from public.faixas_preco f1
  where exists (
    select 1
    from public.faixas_preco f2
    where f2.tabela_id = f1.tabela_id
      and f2.categoria_id <> f1.categoria_id
      and f2.ordem = f1.ordem
  );

  if v_incompat > 0 then
    raise exception 'Existem faixas incompatíveis: % faixas repetem a mesma ordem entre categorias diferentes da mesma tabela. Corrija os dados antes de aplicar esta migration.', v_incompat
      using errcode = '23514';
  end if;
end;
$$;

-- 2. Remover a constraint antiga
alter table public.faixas_preco
  drop constraint if exists faixas_preco_tabela_id_ordem_key;

-- 3. Adicionar a nova constraint composta
alter table public.faixas_preco
  add constraint faixas_preco_tabela_id_categoria_id_ordem_key
    unique (tabela_id, categoria_id, ordem);

-- 4. Documentar a nova constraint
comment on constraint faixas_preco_tabela_id_categoria_id_ordem_key on public.faixas_preco
  is 'A ordem das faixas deve ser única dentro de cada categoria da mesma tabela.';
