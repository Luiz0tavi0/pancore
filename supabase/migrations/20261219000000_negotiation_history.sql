-- Migration: 20261219000000_negotiation_history.sql
-- Tabela de histórico de movimentações de negociações no funil comercial

create table if not exists public.negociacao_historico (
  id uuid primary key default gen_random_uuid(),
  negociacao_id uuid not null references public.negociacoes(id) on delete cascade,
  etapa_anterior text not null check (etapa_anterior in ('novo_lead', 'cotacao', 'em_negociacao', 'venda', 'perdida')),
  nova_etapa text not null check (nova_etapa in ('novo_lead', 'cotacao', 'em_negociacao', 'venda', 'perdida')),
  usuario_id uuid not null references public.profiles(id) on delete restrict,
  motivo text,
  observacao text,
  criado_em timestamptz not null default now()
);

create index negociacao_historico_negociacao_idx
  on public.negociacao_historico(negociacao_id, criado_em desc);

create index negociacao_historico_usuario_idx
  on public.negociacao_historico(usuario_id);

-- RLS: histórico só pode ser lido pelo dono da negociação ou administrador
alter table public.negociacao_historico enable row level security;

create policy negociacao_historico_read
  on public.negociacao_historico for select to authenticated
  using (
    exists (
      select 1 from public.negociacoes n
      where n.id = public.negociacao_historico.negociacao_id
        and (n.owner_id = auth.uid() or public.is_administrador())
    )
  );

-- Só o serviço interno pode inserir (via RPC, não diretamente pelo frontend)
create policy negociacao_historico_insert
  on public.negociacao_historico for insert to authenticated
  with check (
    exists (
      select 1 from public.negociacoes n
      where n.id = public.negociacao_historico.negociacao_id
        and (n.owner_id = auth.uid() or public.is_administrador())
    )
  );

grant select, insert on public.negociacao_historico to authenticated;
