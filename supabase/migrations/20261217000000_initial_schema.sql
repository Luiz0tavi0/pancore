create schema if not exists extensions;
create schema if not exists private;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;

create type public.vehicle_type as enum ('carro', 'moto', 'caminhao');
create type public.profile_role as enum ('vendedor', 'administrador');

create table public.regionais (
  id text primary key check (btrim(id) <> ''),
  nome text not null check (btrim(nome) <> ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.regional_ufs (
  uf text primary key check (uf ~ '^[A-Z]{2}$'),
  regional_id text not null references public.regionais(id) on update cascade on delete restrict
);

create table public.bases (
  id text primary key check (btrim(id) <> ''),
  nome text not null check (btrim(nome) <> ''),
  publico text not null check (publico in ('interno', 'externo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.base_regionais (
  base_id text not null references public.bases(id) on update cascade on delete cascade,
  regional_id text not null references public.regionais(id) on update cascade on delete restrict,
  primary key (base_id, regional_id)
);

create table public.categorias (
  id text primary key check (btrim(id) <> ''),
  nome text not null check (btrim(nome) <> ''),
  tipo_veiculo public.vehicle_type not null,
  desempate integer not null check (desempate >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.servicos (
  id text primary key check (btrim(id) <> ''),
  nome text not null check (btrim(nome) <> ''),
  tipo text not null check (btrim(tipo) <> ''),
  descricao text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.adicionais (
  id text primary key check (btrim(id) <> ''),
  nome text not null check (btrim(nome) <> ''),
  preco_centavos bigint not null check (preco_centavos >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.adicional_conflitos (
  adicional_id text not null references public.adicionais(id) on update cascade on delete cascade,
  conflita_com_id text not null references public.adicionais(id) on update cascade on delete restrict,
  primary key (adicional_id, conflita_com_id),
  check (adicional_id <> conflita_com_id)
);

create table public.planos (
  id text primary key check (btrim(id) <> ''),
  nome text not null check (btrim(nome) <> ''),
  descricao text not null,
  tipo_veiculo public.vehicle_type not null,
  ordem integer not null check (ordem >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plano_regionais (
  plano_id text not null references public.planos(id) on update cascade on delete cascade,
  regional_id text not null references public.regionais(id) on update cascade on delete restrict,
  primary key (plano_id, regional_id)
);

create table public.plano_regional_servicos (
  plano_id text not null,
  regional_id text not null,
  ordem integer not null check (ordem > 0),
  servico_id text not null references public.servicos(id) on update cascade on delete restrict,
  detalhe text,
  primary key (plano_id, regional_id, ordem),
  foreign key (plano_id, regional_id)
    references public.plano_regionais(plano_id, regional_id)
    on update cascade on delete cascade
);

create table public.plano_regional_adicionais (
  plano_id text not null,
  regional_id text not null,
  ordem integer not null check (ordem > 0),
  adicional_id text not null references public.adicionais(id) on update cascade on delete restrict,
  preco_centavos bigint not null check (preco_centavos >= 0),
  primary key (plano_id, regional_id, ordem),
  unique (plano_id, regional_id, adicional_id),
  foreign key (plano_id, regional_id)
    references public.plano_regionais(plano_id, regional_id)
    on update cascade on delete cascade
);

create table public.listas_veiculos (
  id text primary key check (btrim(id) <> ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lista_veiculo_marcas (
  lista_id text not null references public.listas_veiculos(id) on update cascade on delete cascade,
  categoria_id text not null references public.categorias(id) on update cascade on delete restrict,
  ordem integer not null check (ordem > 0),
  marca text not null check (btrim(marca) <> ''),
  ano_minimo integer check (ano_minimo is null or ano_minimo >= 0),
  primary key (lista_id, categoria_id, ordem)
);

create table public.lista_veiculo_familias (
  lista_id text not null,
  categoria_id text not null,
  ordem_marca integer not null,
  ordem integer not null check (ordem > 0),
  familia text not null check (btrim(familia) <> ''),
  primary key (lista_id, categoria_id, ordem_marca, ordem),
  foreign key (lista_id, categoria_id, ordem_marca)
    references public.lista_veiculo_marcas(lista_id, categoria_id, ordem)
    on update cascade on delete cascade
);

create table public.lista_veiculo_versoes (
  lista_id text not null,
  categoria_id text not null,
  ordem_marca integer not null,
  ordem integer not null check (ordem > 0),
  versao text not null check (btrim(versao) <> ''),
  primary key (lista_id, categoria_id, ordem_marca, ordem),
  foreign key (lista_id, categoria_id, ordem_marca)
    references public.lista_veiculo_marcas(lista_id, categoria_id, ordem)
    on update cascade on delete cascade
);

create table public.tabelas_preco (
  id text primary key check (btrim(id) <> ''),
  regional_id text not null references public.regionais(id) on update cascade on delete restrict,
  nome text not null check (btrim(nome) <> ''),
  vigente_de date not null,
  vigente_ate date,
  adesao_padrao_centavos bigint not null check (adesao_padrao_centavos >= 0),
  lista_id text not null references public.listas_veiculos(id) on update cascade on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (vigente_ate is null or vigente_ate >= vigente_de)
);

create table public.tabela_tetos (
  tabela_id text not null references public.tabelas_preco(id) on update cascade on delete cascade,
  categoria_id text not null references public.categorias(id) on update cascade on delete restrict,
  teto_centavos bigint not null check (teto_centavos >= 0),
  primary key (tabela_id, categoria_id)
);

create table public.faixas_preco (
  tabela_id text not null references public.tabelas_preco(id) on update cascade on delete cascade,
  categoria_id text not null references public.categorias(id) on update cascade on delete restrict,
  ordem integer not null check (ordem > 0),
  fipe_de_centavos bigint not null check (fipe_de_centavos >= 0),
  fipe_ate_centavos bigint not null check (fipe_ate_centavos >= fipe_de_centavos),
  adesao_centavos bigint check (adesao_centavos is null or adesao_centavos >= 0),
  participacao_tipo text not null check (participacao_tipo in ('fixa', 'percentual')),
  participacao_centavos bigint,
  participacao_bps integer,
  cobra_rastreador boolean not null,
  primary key (tabela_id, categoria_id, fipe_de_centavos),
  unique (tabela_id, ordem),
  check (
    (participacao_tipo = 'fixa' and participacao_centavos is not null and participacao_centavos >= 0 and participacao_bps is null)
    or
    (participacao_tipo = 'percentual' and participacao_centavos is null and participacao_bps is not null and participacao_bps >= 0)
  ),
  exclude using gist (
    tabela_id with =,
    categoria_id with =,
    int8range(fipe_de_centavos, fipe_ate_centavos, '[]') with &&
  )
);

create table public.faixa_mensalidades (
  tabela_id text not null,
  categoria_id text not null,
  fipe_de_centavos bigint not null,
  plano_id text not null references public.planos(id) on update cascade on delete restrict,
  mensalidade_centavos bigint not null check (mensalidade_centavos >= 0),
  primary key (tabela_id, categoria_id, fipe_de_centavos, plano_id),
  foreign key (tabela_id, categoria_id, fipe_de_centavos)
    references public.faixas_preco(tabela_id, categoria_id, fipe_de_centavos)
    on update cascade on delete cascade
);

create table public.dados_comerciais_metadata (
  id smallint primary key default 1 check (id = 1),
  versao text not null,
  moeda_descricao text not null,
  notas jsonb not null check (jsonb_typeof(notas) = 'array'),
  source_sha256 text not null check (source_sha256 ~ '^[0-9a-f]{64}$'),
  updated_at timestamptz not null default now()
);

create table public.importacoes_comerciais (
  id bigint generated always as identity primary key,
  source_sha256 text not null check (source_sha256 ~ '^[0-9a-f]{64}$'),
  executado_por uuid references auth.users(id) on delete set null,
  relatorio jsonb not null check (jsonb_typeof(relatorio) = 'object'),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null check (btrim(nome) <> ''),
  whatsapp text check (whatsapp is null or btrim(whatsapp) <> ''),
  role public.profile_role not null default 'vendedor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  nome text not null check (btrim(nome) <> ''),
  celular text not null check (btrim(celular) <> ''),
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.veiculos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  placa text,
  tipo public.vehicle_type not null,
  marca text not null check (btrim(marca) <> ''),
  modelo text not null check (btrim(modelo) <> ''),
  ano_modelo integer check (ano_modelo is null or ano_modelo >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.negociacoes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  veiculo_id uuid not null references public.veiculos(id) on delete restrict,
  base_id text not null references public.bases(id) on update cascade on delete restrict,
  uf_circulacao text not null references public.regional_ufs(uf) on update cascade on delete restrict,
  etapa text not null check (etapa in ('novo_lead', 'cotacao', 'em_negociacao', 'venda', 'perdida')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cotacoes (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  negociacao_id uuid not null references public.negociacoes(id) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  responsavel_id uuid not null references public.profiles(id) on delete restrict,
  data_cotacao date not null,
  resultado_status text not null check (resultado_status in ('ok', 'fora_da_tabela')),
  motivo_fora_tabela text check (motivo_fora_tabela is null or motivo_fora_tabela in ('nao_coberto', 'ano_nao_coberto', 'sem_faixa', 'acima_do_teto')),
  valor_fipe_centavos bigint not null check (valor_fipe_centavos >= 0),
  fipe_codigo text,
  fipe_referencia_codigo text,
  fipe_referencia_mes text,
  fipe_provedor text check (fipe_provedor is null or fipe_provedor in ('parallelum', 'brasilapi', 'manual')),
  fipe_origem text not null check (fipe_origem in ('api', 'manual')),
  snapshot jsonb not null check (jsonb_typeof(snapshot) = 'object'),
  created_at timestamptz not null default now(),
  check (
    (resultado_status = 'ok' and motivo_fora_tabela is null)
    or
    (resultado_status = 'fora_da_tabela' and motivo_fora_tabela is not null)
  )
);

create table public.propostas (
  id uuid primary key default gen_random_uuid(),
  cotacao_id uuid not null unique references public.cotacoes(id) on delete restrict,
  owner_id uuid not null references public.profiles(id) on delete restrict,
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  public_snapshot jsonb not null check (jsonb_typeof(public_snapshot) = 'object'),
  valida_ate date not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index clientes_owner_idx on public.clientes(owner_id);
create index veiculos_owner_idx on public.veiculos(owner_id);
create index negociacoes_owner_etapa_idx on public.negociacoes(owner_id, etapa);
create index negociacoes_cliente_idx on public.negociacoes(cliente_id);
create index negociacoes_veiculo_idx on public.negociacoes(veiculo_id);
create index cotacoes_negociacao_created_idx on public.cotacoes(negociacao_id, created_at desc);
create index cotacoes_owner_created_idx on public.cotacoes(owner_id, created_at desc);
create index propostas_owner_idx on public.propostas(owner_id);
create index tabelas_preco_regional_vigencia_idx on public.tabelas_preco(regional_id, vigente_de desc, vigente_ate);
create index faixas_preco_categoria_idx on public.faixas_preco(tabela_id, categoria_id, fipe_de_centavos, fipe_ate_centavos);
create index lista_veiculo_marca_lookup_idx on public.lista_veiculo_marcas(lista_id, categoria_id, lower(marca));

create or replace function public.is_administrador()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'administrador'::public.profile_role
  );
$$;

create or replace function private.import_stats(
  p_total bigint,
  p_existing bigint,
  p_affected bigint
)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'importados', greatest(0, p_total - p_existing),
    'atualizados', greatest(0, p_affected - greatest(0, p_total - p_existing)),
    'ignorados', greatest(0, p_total - p_affected)
  );
$$;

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

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.create_profile_for_new_auth_user();

create or replace function public.prevent_quote_snapshot_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Snapshots de cotação são imutáveis.'
    using errcode = '55000';
end;
$$;

create trigger cotacoes_immutable
before update or delete on public.cotacoes
for each row execute function public.prevent_quote_snapshot_mutation();

create or replace function public.open_public_proposal(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'proposta_id', p.id,
    'valida_ate', p.valida_ate,
    'snapshot', p.public_snapshot
  )
  from public.propostas p
  where p.token_hash = extensions.digest(convert_to(p_token, 'UTF8'), 'sha256')
    and p.valida_ate >= current_date
    and p.revoked_at is null
  limit 1;
$$;

create or replace function public.import_commercial_data(
  p_payload jsonb,
  p_source_sha256 text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_report jsonb := '{}'::jsonb;
  v_database_counts jsonb;
  v_totals jsonb;
  v_total bigint;
  v_existing bigint;
  v_affected bigint;
  v_run_id bigint;
  v_metadata_existing bigint;
begin
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'O conteúdo da importação precisa ser um objeto JSON.'
      using errcode = '22023';
  end if;
  if p_source_sha256 !~ '^[0-9a-f]{64}$' then
    raise exception 'Hash SHA-256 da origem inválido.'
      using errcode = '22023';
  end if;
  if exists (
    select 1
    from unnest(array[
      'regionais', 'regional_ufs', 'bases', 'base_regionais', 'categorias',
      'servicos', 'adicionais', 'adicional_conflitos', 'planos', 'plano_regionais',
      'plano_regional_servicos', 'plano_regional_adicionais', 'listas_veiculos',
      'lista_veiculo_marcas', 'lista_veiculo_familias', 'lista_veiculo_versoes',
      'tabelas_preco', 'tabela_tetos', 'faixas_preco', 'faixa_mensalidades'
    ]) as required(key)
    where coalesce(jsonb_typeof(p_payload -> required.key), 'null') <> 'array'
  ) then
    raise exception 'Payload incompleto: todas as coleções normalizadas são obrigatórias.'
      using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext('pancore.import_commercial_data'));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'regionais') as s(id text, nome text);
  select count(*) into v_existing
  from public.regionais t
  join jsonb_to_recordset(p_payload -> 'regionais') as s(id text, nome text) on s.id = t.id;
  insert into public.regionais as target (id, nome)
  select s.id, s.nome from jsonb_to_recordset(p_payload -> 'regionais') as s(id text, nome text)
  on conflict (id) do update set nome = excluded.nome, updated_at = now()
  where target.nome is distinct from excluded.nome;
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('regionais', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'regional_ufs') as s(uf text, regional_id text);
  select count(*) into v_existing
  from public.regional_ufs t
  join jsonb_to_recordset(p_payload -> 'regional_ufs') as s(uf text, regional_id text) on s.uf = t.uf;
  insert into public.regional_ufs as target (uf, regional_id)
  select s.uf, s.regional_id from jsonb_to_recordset(p_payload -> 'regional_ufs') as s(uf text, regional_id text)
  on conflict (uf) do update set regional_id = excluded.regional_id
  where target.regional_id is distinct from excluded.regional_id;
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('regional_ufs', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'bases') as s(id text, nome text, publico text);
  select count(*) into v_existing from public.bases t
  join jsonb_to_recordset(p_payload -> 'bases') as s(id text, nome text, publico text) on s.id = t.id;
  insert into public.bases as target (id, nome, publico)
  select s.id, s.nome, s.publico from jsonb_to_recordset(p_payload -> 'bases') as s(id text, nome text, publico text)
  on conflict (id) do update set nome = excluded.nome, publico = excluded.publico, updated_at = now()
  where (target.nome, target.publico) is distinct from (excluded.nome, excluded.publico);
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('bases', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'base_regionais') as s(base_id text, regional_id text);
  select count(*) into v_existing from public.base_regionais t
  join jsonb_to_recordset(p_payload -> 'base_regionais') as s(base_id text, regional_id text)
    on (s.base_id, s.regional_id) = (t.base_id, t.regional_id);
  insert into public.base_regionais (base_id, regional_id)
  select s.base_id, s.regional_id from jsonb_to_recordset(p_payload -> 'base_regionais') as s(base_id text, regional_id text)
  on conflict do nothing;
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('base_regionais', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'categorias') as s(id text, nome text, tipo_veiculo public.vehicle_type, desempate integer);
  select count(*) into v_existing from public.categorias t
  join jsonb_to_recordset(p_payload -> 'categorias') as s(id text, nome text, tipo_veiculo public.vehicle_type, desempate integer) on s.id = t.id;
  insert into public.categorias as target (id, nome, tipo_veiculo, desempate)
  select s.id, s.nome, s.tipo_veiculo, s.desempate from jsonb_to_recordset(p_payload -> 'categorias') as s(id text, nome text, tipo_veiculo public.vehicle_type, desempate integer)
  on conflict (id) do update set nome = excluded.nome, tipo_veiculo = excluded.tipo_veiculo, desempate = excluded.desempate, updated_at = now()
  where (target.nome, target.tipo_veiculo, target.desempate) is distinct from (excluded.nome, excluded.tipo_veiculo, excluded.desempate);
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('categorias', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'servicos') as s(id text, nome text, tipo text, descricao text);
  select count(*) into v_existing from public.servicos t
  join jsonb_to_recordset(p_payload -> 'servicos') as s(id text, nome text, tipo text, descricao text) on s.id = t.id;
  insert into public.servicos as target (id, nome, tipo, descricao)
  select s.id, s.nome, s.tipo, s.descricao from jsonb_to_recordset(p_payload -> 'servicos') as s(id text, nome text, tipo text, descricao text)
  on conflict (id) do update set nome = excluded.nome, tipo = excluded.tipo, descricao = excluded.descricao, updated_at = now()
  where (target.nome, target.tipo, target.descricao) is distinct from (excluded.nome, excluded.tipo, excluded.descricao);
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('servicos', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'adicionais') as s(id text, nome text, preco_centavos bigint);
  select count(*) into v_existing from public.adicionais t
  join jsonb_to_recordset(p_payload -> 'adicionais') as s(id text, nome text, preco_centavos bigint) on s.id = t.id;
  insert into public.adicionais as target (id, nome, preco_centavos)
  select s.id, s.nome, s.preco_centavos from jsonb_to_recordset(p_payload -> 'adicionais') as s(id text, nome text, preco_centavos bigint)
  on conflict (id) do update set nome = excluded.nome, preco_centavos = excluded.preco_centavos, updated_at = now()
  where (target.nome, target.preco_centavos) is distinct from (excluded.nome, excluded.preco_centavos);
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('adicionais', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'adicional_conflitos') as s(adicional_id text, conflita_com_id text);
  select count(*) into v_existing from public.adicional_conflitos t
  join jsonb_to_recordset(p_payload -> 'adicional_conflitos') as s(adicional_id text, conflita_com_id text)
    on (s.adicional_id, s.conflita_com_id) = (t.adicional_id, t.conflita_com_id);
  insert into public.adicional_conflitos (adicional_id, conflita_com_id)
  select s.adicional_id, s.conflita_com_id from jsonb_to_recordset(p_payload -> 'adicional_conflitos') as s(adicional_id text, conflita_com_id text)
  on conflict do nothing;
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('adicional_conflitos', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'planos') as s(id text, nome text, descricao text, tipo_veiculo public.vehicle_type, ordem integer);
  select count(*) into v_existing from public.planos t
  join jsonb_to_recordset(p_payload -> 'planos') as s(id text, nome text, descricao text, tipo_veiculo public.vehicle_type, ordem integer) on s.id = t.id;
  insert into public.planos as target (id, nome, descricao, tipo_veiculo, ordem)
  select s.id, s.nome, s.descricao, s.tipo_veiculo, s.ordem from jsonb_to_recordset(p_payload -> 'planos') as s(id text, nome text, descricao text, tipo_veiculo public.vehicle_type, ordem integer)
  on conflict (id) do update set nome = excluded.nome, descricao = excluded.descricao, tipo_veiculo = excluded.tipo_veiculo, ordem = excluded.ordem, updated_at = now()
  where (target.nome, target.descricao, target.tipo_veiculo, target.ordem) is distinct from (excluded.nome, excluded.descricao, excluded.tipo_veiculo, excluded.ordem);
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('planos', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'plano_regionais') as s(plano_id text, regional_id text);
  select count(*) into v_existing from public.plano_regionais t
  join jsonb_to_recordset(p_payload -> 'plano_regionais') as s(plano_id text, regional_id text)
    on (s.plano_id, s.regional_id) = (t.plano_id, t.regional_id);
  insert into public.plano_regionais (plano_id, regional_id)
  select s.plano_id, s.regional_id from jsonb_to_recordset(p_payload -> 'plano_regionais') as s(plano_id text, regional_id text)
  on conflict do nothing;
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('plano_regionais', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'plano_regional_servicos') as s(plano_id text, regional_id text, ordem integer, servico_id text, detalhe text);
  select count(*) into v_existing from public.plano_regional_servicos t
  join jsonb_to_recordset(p_payload -> 'plano_regional_servicos') as s(plano_id text, regional_id text, ordem integer, servico_id text, detalhe text)
    on (s.plano_id, s.regional_id, s.ordem) = (t.plano_id, t.regional_id, t.ordem);
  insert into public.plano_regional_servicos as target (plano_id, regional_id, ordem, servico_id, detalhe)
  select s.plano_id, s.regional_id, s.ordem, s.servico_id, s.detalhe from jsonb_to_recordset(p_payload -> 'plano_regional_servicos') as s(plano_id text, regional_id text, ordem integer, servico_id text, detalhe text)
  on conflict (plano_id, regional_id, ordem) do update set servico_id = excluded.servico_id, detalhe = excluded.detalhe
  where (target.servico_id, target.detalhe) is distinct from (excluded.servico_id, excluded.detalhe);
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('plano_regional_servicos', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'plano_regional_adicionais') as s(plano_id text, regional_id text, ordem integer, adicional_id text, preco_centavos bigint);
  select count(*) into v_existing from public.plano_regional_adicionais t
  join jsonb_to_recordset(p_payload -> 'plano_regional_adicionais') as s(plano_id text, regional_id text, ordem integer, adicional_id text, preco_centavos bigint)
    on (s.plano_id, s.regional_id, s.ordem) = (t.plano_id, t.regional_id, t.ordem);
  insert into public.plano_regional_adicionais as target (plano_id, regional_id, ordem, adicional_id, preco_centavos)
  select s.plano_id, s.regional_id, s.ordem, s.adicional_id, s.preco_centavos from jsonb_to_recordset(p_payload -> 'plano_regional_adicionais') as s(plano_id text, regional_id text, ordem integer, adicional_id text, preco_centavos bigint)
  on conflict (plano_id, regional_id, ordem) do update set adicional_id = excluded.adicional_id, preco_centavos = excluded.preco_centavos
  where (target.adicional_id, target.preco_centavos) is distinct from (excluded.adicional_id, excluded.preco_centavos);
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('plano_regional_adicionais', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'listas_veiculos') as s(id text);
  select count(*) into v_existing from public.listas_veiculos t
  join jsonb_to_recordset(p_payload -> 'listas_veiculos') as s(id text) on s.id = t.id;
  insert into public.listas_veiculos (id)
  select s.id from jsonb_to_recordset(p_payload -> 'listas_veiculos') as s(id text)
  on conflict (id) do nothing;
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('listas_veiculos', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'lista_veiculo_marcas') as s(lista_id text, categoria_id text, ordem integer, marca text, ano_minimo integer);
  select count(*) into v_existing from public.lista_veiculo_marcas t
  join jsonb_to_recordset(p_payload -> 'lista_veiculo_marcas') as s(lista_id text, categoria_id text, ordem integer, marca text, ano_minimo integer)
    on (s.lista_id, s.categoria_id, s.ordem) = (t.lista_id, t.categoria_id, t.ordem);
  insert into public.lista_veiculo_marcas as target (lista_id, categoria_id, ordem, marca, ano_minimo)
  select s.lista_id, s.categoria_id, s.ordem, s.marca, s.ano_minimo from jsonb_to_recordset(p_payload -> 'lista_veiculo_marcas') as s(lista_id text, categoria_id text, ordem integer, marca text, ano_minimo integer)
  on conflict (lista_id, categoria_id, ordem) do update set marca = excluded.marca, ano_minimo = excluded.ano_minimo
  where (target.marca, target.ano_minimo) is distinct from (excluded.marca, excluded.ano_minimo);
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('lista_veiculo_marcas', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'lista_veiculo_familias') as s(lista_id text, categoria_id text, ordem_marca integer, ordem integer, familia text);
  select count(*) into v_existing from public.lista_veiculo_familias t
  join jsonb_to_recordset(p_payload -> 'lista_veiculo_familias') as s(lista_id text, categoria_id text, ordem_marca integer, ordem integer, familia text)
    on (s.lista_id, s.categoria_id, s.ordem_marca, s.ordem) = (t.lista_id, t.categoria_id, t.ordem_marca, t.ordem);
  insert into public.lista_veiculo_familias as target (lista_id, categoria_id, ordem_marca, ordem, familia)
  select s.lista_id, s.categoria_id, s.ordem_marca, s.ordem, s.familia from jsonb_to_recordset(p_payload -> 'lista_veiculo_familias') as s(lista_id text, categoria_id text, ordem_marca integer, ordem integer, familia text)
  on conflict (lista_id, categoria_id, ordem_marca, ordem) do update set familia = excluded.familia
  where target.familia is distinct from excluded.familia;
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('lista_veiculo_familias', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'lista_veiculo_versoes') as s(lista_id text, categoria_id text, ordem_marca integer, ordem integer, versao text);
  select count(*) into v_existing from public.lista_veiculo_versoes t
  join jsonb_to_recordset(p_payload -> 'lista_veiculo_versoes') as s(lista_id text, categoria_id text, ordem_marca integer, ordem integer, versao text)
    on (s.lista_id, s.categoria_id, s.ordem_marca, s.ordem) = (t.lista_id, t.categoria_id, t.ordem_marca, t.ordem);
  insert into public.lista_veiculo_versoes as target (lista_id, categoria_id, ordem_marca, ordem, versao)
  select s.lista_id, s.categoria_id, s.ordem_marca, s.ordem, s.versao from jsonb_to_recordset(p_payload -> 'lista_veiculo_versoes') as s(lista_id text, categoria_id text, ordem_marca integer, ordem integer, versao text)
  on conflict (lista_id, categoria_id, ordem_marca, ordem) do update set versao = excluded.versao
  where target.versao is distinct from excluded.versao;
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('lista_veiculo_versoes', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'tabelas_preco') as s(id text, regional_id text, nome text, vigente_de date, vigente_ate date, adesao_padrao_centavos bigint, lista_id text);
  select count(*) into v_existing from public.tabelas_preco t
  join jsonb_to_recordset(p_payload -> 'tabelas_preco') as s(id text, regional_id text, nome text, vigente_de date, vigente_ate date, adesao_padrao_centavos bigint, lista_id text) on s.id = t.id;
  insert into public.tabelas_preco as target (id, regional_id, nome, vigente_de, vigente_ate, adesao_padrao_centavos, lista_id)
  select s.id, s.regional_id, s.nome, s.vigente_de, s.vigente_ate, s.adesao_padrao_centavos, s.lista_id from jsonb_to_recordset(p_payload -> 'tabelas_preco') as s(id text, regional_id text, nome text, vigente_de date, vigente_ate date, adesao_padrao_centavos bigint, lista_id text)
  on conflict (id) do update set regional_id = excluded.regional_id, nome = excluded.nome, vigente_de = excluded.vigente_de, vigente_ate = excluded.vigente_ate, adesao_padrao_centavos = excluded.adesao_padrao_centavos, lista_id = excluded.lista_id, updated_at = now()
  where (target.regional_id, target.nome, target.vigente_de, target.vigente_ate, target.adesao_padrao_centavos, target.lista_id)
    is distinct from (excluded.regional_id, excluded.nome, excluded.vigente_de, excluded.vigente_ate, excluded.adesao_padrao_centavos, excluded.lista_id);
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('tabelas_preco', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'tabela_tetos') as s(tabela_id text, categoria_id text, teto_centavos bigint);
  select count(*) into v_existing from public.tabela_tetos t
  join jsonb_to_recordset(p_payload -> 'tabela_tetos') as s(tabela_id text, categoria_id text, teto_centavos bigint)
    on (s.tabela_id, s.categoria_id) = (t.tabela_id, t.categoria_id);
  insert into public.tabela_tetos as target (tabela_id, categoria_id, teto_centavos)
  select s.tabela_id, s.categoria_id, s.teto_centavos from jsonb_to_recordset(p_payload -> 'tabela_tetos') as s(tabela_id text, categoria_id text, teto_centavos bigint)
  on conflict (tabela_id, categoria_id) do update set teto_centavos = excluded.teto_centavos
  where target.teto_centavos is distinct from excluded.teto_centavos;
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('tabela_tetos', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'faixas_preco') as s(tabela_id text, categoria_id text, ordem integer, fipe_de_centavos bigint, fipe_ate_centavos bigint, adesao_centavos bigint, participacao_tipo text, participacao_centavos bigint, participacao_bps integer, cobra_rastreador boolean);
  select count(*) into v_existing from public.faixas_preco t
  join jsonb_to_recordset(p_payload -> 'faixas_preco') as s(tabela_id text, categoria_id text, ordem integer, fipe_de_centavos bigint, fipe_ate_centavos bigint, adesao_centavos bigint, participacao_tipo text, participacao_centavos bigint, participacao_bps integer, cobra_rastreador boolean)
    on (s.tabela_id, s.categoria_id, s.fipe_de_centavos) = (t.tabela_id, t.categoria_id, t.fipe_de_centavos);
  insert into public.faixas_preco as target (tabela_id, categoria_id, ordem, fipe_de_centavos, fipe_ate_centavos, adesao_centavos, participacao_tipo, participacao_centavos, participacao_bps, cobra_rastreador)
  select s.tabela_id, s.categoria_id, s.ordem, s.fipe_de_centavos, s.fipe_ate_centavos, s.adesao_centavos, s.participacao_tipo, s.participacao_centavos, s.participacao_bps, s.cobra_rastreador
  from jsonb_to_recordset(p_payload -> 'faixas_preco') as s(tabela_id text, categoria_id text, ordem integer, fipe_de_centavos bigint, fipe_ate_centavos bigint, adesao_centavos bigint, participacao_tipo text, participacao_centavos bigint, participacao_bps integer, cobra_rastreador boolean)
  on conflict (tabela_id, categoria_id, fipe_de_centavos) do update set ordem = excluded.ordem, fipe_ate_centavos = excluded.fipe_ate_centavos, adesao_centavos = excluded.adesao_centavos, participacao_tipo = excluded.participacao_tipo, participacao_centavos = excluded.participacao_centavos, participacao_bps = excluded.participacao_bps, cobra_rastreador = excluded.cobra_rastreador
  where (target.ordem, target.fipe_ate_centavos, target.adesao_centavos, target.participacao_tipo, target.participacao_centavos, target.participacao_bps, target.cobra_rastreador)
    is distinct from (excluded.ordem, excluded.fipe_ate_centavos, excluded.adesao_centavos, excluded.participacao_tipo, excluded.participacao_centavos, excluded.participacao_bps, excluded.cobra_rastreador);
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('faixas_preco', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_total from jsonb_to_recordset(p_payload -> 'faixa_mensalidades') as s(tabela_id text, categoria_id text, fipe_de_centavos bigint, plano_id text, mensalidade_centavos bigint);
  select count(*) into v_existing from public.faixa_mensalidades t
  join jsonb_to_recordset(p_payload -> 'faixa_mensalidades') as s(tabela_id text, categoria_id text, fipe_de_centavos bigint, plano_id text, mensalidade_centavos bigint)
    on (s.tabela_id, s.categoria_id, s.fipe_de_centavos, s.plano_id) = (t.tabela_id, t.categoria_id, t.fipe_de_centavos, t.plano_id);
  insert into public.faixa_mensalidades as target (tabela_id, categoria_id, fipe_de_centavos, plano_id, mensalidade_centavos)
  select s.tabela_id, s.categoria_id, s.fipe_de_centavos, s.plano_id, s.mensalidade_centavos
  from jsonb_to_recordset(p_payload -> 'faixa_mensalidades') as s(tabela_id text, categoria_id text, fipe_de_centavos bigint, plano_id text, mensalidade_centavos bigint)
  on conflict (tabela_id, categoria_id, fipe_de_centavos, plano_id) do update set mensalidade_centavos = excluded.mensalidade_centavos
  where target.mensalidade_centavos is distinct from excluded.mensalidade_centavos;
  get diagnostics v_affected = row_count;
  v_report := v_report || jsonb_build_object('faixa_mensalidades', private.import_stats(v_total, v_existing, v_affected));

  select count(*) into v_metadata_existing from public.dados_comerciais_metadata where id = 1;
  select count(*) into v_affected
  from public.dados_comerciais_metadata t
  where t.id = 1
    and (t.versao, t.moeda_descricao, t.notas, t.source_sha256)
      is distinct from (
        p_payload #>> '{metadata,versao}',
        p_payload #>> '{metadata,moeda_descricao}',
        p_payload #> '{metadata,notas}',
        p_source_sha256
      );
  insert into public.dados_comerciais_metadata as target (id, versao, moeda_descricao, notas, source_sha256)
  values (1, p_payload #>> '{metadata,versao}', p_payload #>> '{metadata,moeda_descricao}', p_payload #> '{metadata,notas}', p_source_sha256)
  on conflict (id) do update set versao = excluded.versao, moeda_descricao = excluded.moeda_descricao, notas = excluded.notas, source_sha256 = excluded.source_sha256, updated_at = now()
  where (target.versao, target.moeda_descricao, target.notas, target.source_sha256)
    is distinct from (excluded.versao, excluded.moeda_descricao, excluded.notas, excluded.source_sha256);
  get diagnostics v_total = row_count;
  v_report := v_report || jsonb_build_object('metadata', private.import_stats(1, v_metadata_existing, v_total));

  select jsonb_build_object(
    'importados', coalesce(sum((value ->> 'importados')::bigint), 0),
    'atualizados', coalesce(sum((value ->> 'atualizados')::bigint), 0),
    'ignorados', coalesce(sum((value ->> 'ignorados')::bigint), 0),
    'erros', 0
  )
  into v_totals
  from jsonb_each(v_report);

  select jsonb_build_object(
    'regionais', (select count(*) from public.regionais),
    'regional_ufs', (select count(*) from public.regional_ufs),
    'bases', (select count(*) from public.bases),
    'base_regionais', (select count(*) from public.base_regionais),
    'categorias', (select count(*) from public.categorias),
    'servicos', (select count(*) from public.servicos),
    'adicionais', (select count(*) from public.adicionais),
    'adicional_conflitos', (select count(*) from public.adicional_conflitos),
    'planos', (select count(*) from public.planos),
    'plano_regionais', (select count(*) from public.plano_regionais),
    'plano_regional_servicos', (select count(*) from public.plano_regional_servicos),
    'plano_regional_adicionais', (select count(*) from public.plano_regional_adicionais),
    'listas_veiculos', (select count(*) from public.listas_veiculos),
    'lista_veiculo_marcas', (select count(*) from public.lista_veiculo_marcas),
    'lista_veiculo_familias', (select count(*) from public.lista_veiculo_familias),
    'lista_veiculo_versoes', (select count(*) from public.lista_veiculo_versoes),
    'tabelas_preco', (select count(*) from public.tabelas_preco),
    'tabela_tetos', (select count(*) from public.tabela_tetos),
    'faixas_preco', (select count(*) from public.faixas_preco),
    'faixa_mensalidades', (select count(*) from public.faixa_mensalidades)
  )
  into v_database_counts;

  insert into public.importacoes_comerciais (source_sha256, executado_por, relatorio)
  values (p_source_sha256, auth.uid(), jsonb_build_object('detalhes', v_report, 'totais', v_totals, 'banco', v_database_counts))
  returning id into v_run_id;

  return jsonb_build_object(
    'importacao_id', v_run_id,
    'source_sha256', p_source_sha256,
    'detalhes', v_report,
    'totais', v_totals,
    'banco', v_database_counts
  );
end;
$$;

alter table public.regionais enable row level security;
alter table public.regional_ufs enable row level security;
alter table public.bases enable row level security;
alter table public.base_regionais enable row level security;
alter table public.categorias enable row level security;
alter table public.servicos enable row level security;
alter table public.adicionais enable row level security;
alter table public.adicional_conflitos enable row level security;
alter table public.planos enable row level security;
alter table public.plano_regionais enable row level security;
alter table public.plano_regional_servicos enable row level security;
alter table public.plano_regional_adicionais enable row level security;
alter table public.listas_veiculos enable row level security;
alter table public.lista_veiculo_marcas enable row level security;
alter table public.lista_veiculo_familias enable row level security;
alter table public.lista_veiculo_versoes enable row level security;
alter table public.tabelas_preco enable row level security;
alter table public.tabela_tetos enable row level security;
alter table public.faixas_preco enable row level security;
alter table public.faixa_mensalidades enable row level security;
alter table public.dados_comerciais_metadata enable row level security;
alter table public.importacoes_comerciais enable row level security;
alter table public.profiles enable row level security;
alter table public.clientes enable row level security;
alter table public.veiculos enable row level security;
alter table public.negociacoes enable row level security;
alter table public.cotacoes enable row level security;
alter table public.propostas enable row level security;

do $$
declare
  v_table text;
  v_tables text[] := array[
    'regionais', 'regional_ufs', 'bases', 'base_regionais', 'categorias',
    'servicos', 'adicionais', 'adicional_conflitos', 'planos', 'plano_regionais',
    'plano_regional_servicos', 'plano_regional_adicionais', 'listas_veiculos',
    'lista_veiculo_marcas', 'lista_veiculo_familias', 'lista_veiculo_versoes',
    'tabelas_preco', 'tabela_tetos', 'faixas_preco', 'faixa_mensalidades'
  ];
  v_admin_tables text[] := array[
    'regionais', 'regional_ufs', 'bases', 'base_regionais', 'categorias',
    'servicos', 'adicionais', 'adicional_conflitos', 'planos', 'plano_regionais',
    'plano_regional_servicos', 'plano_regional_adicionais', 'tabelas_preco',
    'tabela_tetos', 'faixas_preco', 'faixa_mensalidades'
  ];
begin
  foreach v_table in array v_tables loop
    execute format(
      'create policy %I on public.%I for select to authenticated using (true)',
      v_table || '_authenticated_read',
      v_table
    );
  end loop;
  foreach v_table in array v_admin_tables loop
    execute format(
      'create policy %I on public.%I for all to authenticated using (public.is_administrador()) with check (public.is_administrador())',
      v_table || '_administrator_write',
      v_table
    );
  end loop;
end;
$$;

create policy dados_comerciais_metadata_read
  on public.dados_comerciais_metadata for select to authenticated using (true);
create policy dados_comerciais_metadata_admin
  on public.dados_comerciais_metadata for all to authenticated
  using (public.is_administrador()) with check (public.is_administrador());
create policy importacoes_comerciais_admin_read
  on public.importacoes_comerciais for select to authenticated using (public.is_administrador());

create policy profiles_read
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_administrador());
create policy profiles_update_own_contact
  on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy clientes_read
  on public.clientes for select to authenticated
  using (owner_id = auth.uid() or public.is_administrador());
create policy clientes_insert
  on public.clientes for insert to authenticated
  with check (owner_id = auth.uid() or public.is_administrador());
create policy clientes_update
  on public.clientes for update to authenticated
  using (owner_id = auth.uid() or public.is_administrador())
  with check (owner_id = auth.uid() or public.is_administrador());
create policy clientes_delete
  on public.clientes for delete to authenticated
  using (owner_id = auth.uid() or public.is_administrador());

create policy veiculos_read
  on public.veiculos for select to authenticated
  using (owner_id = auth.uid() or public.is_administrador());
create policy veiculos_insert
  on public.veiculos for insert to authenticated
  with check (owner_id = auth.uid() or public.is_administrador());
create policy veiculos_update
  on public.veiculos for update to authenticated
  using (owner_id = auth.uid() or public.is_administrador())
  with check (owner_id = auth.uid() or public.is_administrador());
create policy veiculos_delete
  on public.veiculos for delete to authenticated
  using (owner_id = auth.uid() or public.is_administrador());

create policy negociacoes_read
  on public.negociacoes for select to authenticated
  using (owner_id = auth.uid() or public.is_administrador());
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

create policy cotacoes_read
  on public.cotacoes for select to authenticated
  using (owner_id = auth.uid() or public.is_administrador());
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

create policy propostas_read
  on public.propostas for select to authenticated
  using (owner_id = auth.uid() or public.is_administrador());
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

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on
  public.regionais, public.regional_ufs, public.bases, public.base_regionais,
  public.categorias, public.servicos, public.adicionais, public.adicional_conflitos,
  public.planos, public.plano_regionais, public.plano_regional_servicos,
  public.plano_regional_adicionais, public.tabelas_preco,
  public.tabela_tetos, public.faixas_preco, public.faixa_mensalidades
to authenticated;
grant select on public.listas_veiculos, public.lista_veiculo_marcas, public.lista_veiculo_familias, public.lista_veiculo_versoes to authenticated;
grant select, update on public.dados_comerciais_metadata to authenticated;
grant select on public.importacoes_comerciais to authenticated;
grant select on public.profiles, public.clientes, public.veiculos, public.negociacoes, public.cotacoes, public.propostas to authenticated;
grant insert, update, delete on public.clientes, public.veiculos to authenticated;
grant insert, update on public.negociacoes to authenticated;
revoke update on table public.profiles from public, anon, authenticated;
grant update (nome, whatsapp) on public.profiles to authenticated;
revoke select on table public.cotacoes, public.propostas from public, anon;
grant insert on table public.cotacoes, public.propostas to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

revoke truncate on all tables in schema public from public, anon, authenticated;

alter default privileges for role postgres
  revoke truncate on tables from public, anon, authenticated;
alter default privileges for role postgres in schema public
  revoke truncate on tables from public, anon, authenticated;
alter default privileges for role postgres in schema public
  grant all on tables to service_role;
alter default privileges for role postgres in schema public
  grant usage, select on sequences to service_role;

revoke all on schema private from public, anon, authenticated;
revoke all on function private.import_stats(bigint, bigint, bigint) from public, anon, authenticated;
revoke all on function public.import_commercial_data(jsonb, text) from public, anon, authenticated;
grant execute on function public.import_commercial_data(jsonb, text) to service_role;
revoke all on function public.open_public_proposal(text) from public;
grant execute on function public.open_public_proposal(text) to anon, authenticated;
revoke all on function public.is_administrador() from public, anon;
grant execute on function public.is_administrador() to authenticated, service_role;
