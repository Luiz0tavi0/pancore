# Pancore

Sistema de gestão de negociações e cotações de proteção veicular. O repositório contém o motor de cotação e a preparação do esquema/importação de dados comerciais para Supabase.

## Requisitos locais

- Node.js 22.6 ou superior (o importador usa o suporte nativo do Node para TypeScript).
- pnpm.
- Projeto Supabase gerenciado.
- Supabase CLI para aplicar migrações.

Instale dependências e valide o projeto:

```bash
pnpm install
pnpm exec tsc --noEmit
pnpm test
pnpm lint
pnpm build
```

## Configuração do Supabase

1. Crie um projeto no painel Supabase. O projeto precisa ter PostgreSQL e Supabase Auth habilitados; habilite o provedor de e-mail em **Authentication → Providers → Email** para cadastro/login por e-mail. As migrações habilitam RLS e `pgcrypto`/`btree_gist`.
2. Copie `.env.example` para `.env.local`. Em **Project Settings → API Keys**, obtenha a URL e a chave pública publishable para `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Informe a mesma URL em `SUPABASE_URL`.
3. Para importar os dados, obtenha a chave privada `service_role`/secret em **Project Settings → API Keys** e configure `SUPABASE_SERVICE_ROLE_KEY` somente no `.env.local`. Essa chave ignora RLS: não use prefixo `NEXT_PUBLIC_`, não a envie pelo chat e não a versione.
4. Aplique as migrações:

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
```

`SEU_PROJECT_REF` é o identificador do projeto exibido no painel e na URL do projeto. Esses comandos vinculam o CLI ao projeto e aplicam, em ordem, as migrações versionadas; não criam o projeto nem tabelas manualmente.

5. Execute a importação:

```bash
pnpm import:commercial-data
```

O comando valida o arquivo oficial `docs/requisitos/dados.json`, chama uma única RPC transacional e imprime contagens por entidade e no banco. A RPC usa upsert e não apaga registros ausentes do arquivo. Se uma restrição ou referência falhar, toda a transação é revertida e o processo termina com erro.

Para criar o perfil inicial de administrador, crie primeiro o usuário em **Authentication → Users** e, no SQL Editor, altere o perfil associado ao UUID desse usuário:

```sql
update public.profiles
set role = 'administrador'
where id = 'UUID_DO_USUARIO';
```

Não use a chave `service_role` no navegador nem em comandos compartilhados. `.env.local` está ignorado pelo Git; `.env.example` contém apenas nomes e valores fictícios.
