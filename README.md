# Pancore — Motor de Cotações

Sistema web para gestão de negociações e emissão de cotações de proteção veicular. O Pancore permite cadastrar clientes e veículos, calcular planos conforme as regras comerciais, gerar propostas públicas e acompanhar negociações em um funil de vendas.

## Visão geral

O sistema centraliza o processo comercial em um fluxo:

1. Cadastro de cliente e veículo.
2. Identificação da regional, categoria e tabela de preços aplicável.
3. Consulta do valor FIPE ou preenchimento manual.
4. Simulação dos planos disponíveis.
5. Seleção de plano, adicionais, cupom e condições de adesão.
6. Geração de uma cotação numerada e imutável.
7. Criação de uma proposta pública compartilhável.
8. Acompanhamento da negociação no funil comercial.

Veículos fora das condições comerciais também podem gerar cotações, com o motivo da indisponibilidade registrado.

## Tecnologias

- **Next.js 16** — aplicação web e rotas server-side.
- **React** — interface.
- **TypeScript** — tipagem e segurança do código.
- **Supabase** — PostgreSQL, autenticação, persistência e funções RPC.
- **Tailwind CSS 4** — estilização.
- **Zod** — validação de dados.
- **Vitest** — testes automatizados.
- **Vercel** — implantação da aplicação.

## Funcionalidades

### Gestão comercial

- Cadastro e consulta de clientes.
- Cadastro de veículos e informações de circulação.
- Organização das negociações por etapas.
- Histórico de cotações e propostas.
- Acompanhamento do processo comercial.

### Motor de cotações

O cálculo é implementado em TypeScript, separado da interface.

O motor considera:

- Estado de circulação e regional atendida pela base.
- Vigência das tabelas de preços.
- Categoria e identificação do veículo.
- Faixas de valor FIPE e limites de cobertura.
- Planos disponíveis para cada categoria.
- Serviços e adicionais por regional.
- Conflitos entre adicionais.
- Descontos por cupom.
- Adesão original e valor combinado.
- Participação em evento.

Os valores monetários são tratados em centavos inteiros, evitando imprecisões de ponto flutuante.

### Consulta FIPE

A aplicação utiliza a API pública:

https://fipe.parallelum.com.br/api/v2

A consulta permite obter informações de marca, modelo, ano e valor do veículo.

Também existe a possibilidade de informar o valor FIPE manualmente, caso a API esteja indisponível ou limite as requisições.

### Propostas públicas

Cada cotação salva gera uma proposta acessível por link público, sem necessidade de autenticação.

A proposta apresenta as informações comerciais registradas no momento da cotação e possui validade de sete dias.

### Funil de negociações

As etapas do processo comercial são:

- `novo_lead`
- `cotacao`
- `em_negociacao`
- `venda`
- `perdida`

O salvamento da cotação e a criação da proposta acontecem de forma transacional. Quando a cotação é salva com sucesso, uma negociação em `novo_lead` avança para `cotacao`.

A etapa `em_negociacao` é avançada manualmente pelo vendedor.

## Requisitos

- Node.js compatível com a versão utilizada pelo Next.js 16.
- pnpm.
- Projeto Supabase.
- Chaves de acesso do Supabase.
- Docker, caso utilize o Supabase local.

## Instalação

Clone o repositório:

```bash
git clone <URL_DO_REPOSITORIO>
cd pancore
```

Instale as dependências:

```bash
pnpm install
```

Crie o arquivo `.env.local` na raiz do projeto.

## Variáveis de ambiente

Configure as seguintes variáveis:

```env
# Supabase — aplicação
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

# Supabase — operações administrativas no servidor
SUPABASE_SECRET_KEY=

# Supabase CLI — senha do banco, se necessário
SUPABASE_DB_PASSWORD=
```

### Descrição

| Variável | Finalidade |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública utilizada pela aplicação |
| `SUPABASE_SECRET_KEY` | Chave administrativa para operações exclusivamente server-side |
| `SUPABASE_DB_PASSWORD` | Senha do banco utilizada pelo Supabase CLI, quando necessária |

**Segurança:**

- Nunca publique o arquivo `.env.local`.
- Nunca utilize `SUPABASE_SECRET_KEY` em componentes client-side.
- Nunca exponha chaves administrativas com prefixo `NEXT_PUBLIC_`.
- Não versione credenciais no Git.
- Utilize as variáveis de ambiente apropriadas no ambiente de produção.

## Executando localmente

Inicie o servidor de desenvolvimento:

```bash
pnpm dev
```

A aplicação ficará disponível em:

http://localhost:3000

Para gerar a versão de produção:

```bash
pnpm build
```

Para executar a aplicação compilada:

```bash
pnpm start
```

## Supabase

O Supabase é responsável pela autenticação, banco de dados e persistência das informações comerciais.

As migrations do banco estão em:

```text
supabase/migrations/
```

### Ambiente local

Caso utilize o Supabase local, inicie os serviços:

```bash
pnpm exec supabase start
```

Para aplicar as migrations e reconstruir o banco local:

```bash
pnpm exec supabase db reset
```

> **Atenção:** `supabase db reset` reconstrói o banco local e pode apagar os dados existentes nele. Não utilize esse comando em produção.

Para consultar o status dos serviços:

```bash
pnpm exec supabase status
```

### Banco remoto

As migrations devem ser aplicadas conforme o histórico e o estado do banco remoto.

Antes de aplicar alterações:

1. Confira as migrations existentes.
2. Verifique quais já foram aplicadas.
3. Faça backup quando necessário.
4. Utilize migrations incrementais para alterações em bancos já utilizados.

Não execute operações destrutivas em produção sem avaliar previamente seus efeitos.

## Importação dos dados comerciais

Os dados comerciais iniciais são disponibilizados em `dados.json`.

O conjunto de dados contempla regionais, bases, categorias, serviços, adicionais, planos, tabelas de preços, faixas e informações de veículos.

O projeto possui um script de importação:

```bash
node --env-file=./.env.local --import tsx scripts/import-commercial-data.ts
```

A importação utiliza acesso administrativo ao Supabase e deve ser executada somente em ambiente seguro, com as credenciais configuradas no servidor.

## Estrutura do projeto

Organização geral:

```text
pancore/
├── docs/
├── public/
├── scripts/
│   └── import-commercial-data.ts
├── src/
│   ├── app/
│   ├── features/
│   ├── server/
│   └── ...
├── supabase/
│   └── migrations/
├── tests/
├── dados.json
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
└── vitest.config.mts
```

### Responsabilidades

- `src/app`: rotas e páginas da aplicação.
- `src/features`: funcionalidades organizadas por domínio.
- `src/server`: operações executadas no servidor.
- `supabase/migrations`: evolução do schema e funções do banco.
- `scripts`: scripts auxiliares e importação de dados.
- `tests`: testes automatizados.
- `docs`: documentação complementar.

## Persistência e integridade

Uma cotação salva representa um snapshot imutável das condições comerciais utilizadas no cálculo.

Isso significa que alterações futuras nas tabelas, planos, serviços ou adicionais não modificam cotações antigas.

O processo de persistência utiliza a função RPC `save_quote_and_proposal`, responsável por:

- Validar a negociação.
- Registrar a cotação.
- Gerar o número sequencial.
- Registrar a proposta pública.
- Atualizar a etapa da negociação quando aplicável.
- Garantir atomicidade da operação.

A operação utiliza uma chave de idempotência para evitar duplicidade em tentativas repetidas de salvamento.

## Testes

O projeto utiliza Vitest para testes automatizados.

Para executar os testes:

```bash
pnpm exec vitest run
```

Para executar em modo de observação:

```bash
pnpm exec vitest
```

Os testes do motor devem validar as regras comerciais e os valores calculados em centavos, incluindo situações de veículos fora da tabela, limites de cobertura, descontos e conflitos entre adicionais.

## Implantação

A aplicação pode ser publicada na Vercel.

Passos gerais:

1. Conecte o repositório GitHub à Vercel.
2. Configure as variáveis de ambiente de produção.
3. Confirme a conexão com o projeto Supabase correto.
4. Verifique se as migrations necessárias já foram aplicadas.
5. Publique a aplicação.
6. Teste autenticação, criação de negociação, cotação e abertura de proposta pública.

A chave administrativa do Supabase deve permanecer exclusivamente no ambiente server-side.

## Segurança

- Autenticação gerenciada pelo Supabase.
- Controle de acesso por perfil.
- Operações administrativas executadas no servidor.
- Validações no servidor e no banco de dados.
- Políticas de segurança e permissões no Supabase.
- Propostas públicas acessadas por token.
- Hash SHA-256 dos tokens armazenados no banco.
- Cotações imutáveis após a gravação.
- Chaves administrativas fora do navegador.

## Regras importantes de negócio

- Valores monetários são armazenados em centavos inteiros.
- Datas comerciais utilizam o formato `AAAA-MM-DD`.
- A proposta possui validade de sete dias a partir da data da cotação.
- A mensalidade é calculada a partir da tabela, dos adicionais e do desconto.
- A adesão pode ser combinada, preservando o valor original.
- A participação em evento segue as regras da faixa aplicável.
- Uma cotação antiga não é recalculada quando as tabelas comerciais mudam.
- Veículos fora das condições de cobertura também podem ter o resultado registrado.

## Documentação complementar

- `playbook.md`: regras de negócio do motor de cotações.
- `dados.json`: conjunto de dados comerciais e casos de conferência.
- `manual-do-teste-motor-de-cotacoes.pdf`: especificação funcional e referência do fluxo esperado.

