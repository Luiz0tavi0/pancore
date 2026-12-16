# Arquitetura — Pancore

## 1. Objetivo

Definir a arquitetura técnica do Pancore, um sistema de gestão de negociações e emissão de cotações de proteção veicular.

A arquitetura deve priorizar:

- Simplicidade.
- Segurança.
- Separação de responsabilidades.
- Facilidade de manutenção.
- Integridade dos cálculos.
- Imutabilidade das cotações.
- Baixo custo operacional.
- Adequação ao MVP.

Não introduzir infraestrutura ou abstrações sem necessidade comprovada.

## 2. Stack tecnológica

### Aplicação

- Next.js com App Router.
- React.
- TypeScript.
- Node.js no ambiente de execução.
- pnpm como gerenciador de pacotes.

### Interface

- Tailwind CSS 4.
- shadcn/ui.
- Lucide React.
- Inter como tipografia.
- React Hook Form para formulários complexos.
- Zod para validação.

### Backend e persistência

- Supabase gerenciado.
- PostgreSQL.
- Supabase Auth.
- Row Level Security.
- Supabase JS para acesso aos dados.

### Deploy

- Vercel para aplicação Next.js.
- Supabase para banco, autenticação e serviços associados.

Não criar backend Node.js separado no MVP. Utilizar Server Actions, Route Handlers e serviços server-side do Next.js.

## 3. Arquitetura geral

O Pancore utiliza uma arquitetura de monólito modular.

```text
Frontend Next.js
       |
       v
Server Actions / Route Handlers
       |
       v
Serviços de aplicação
       |
       +---------------------+
       |                     |
       v                     v
Motor de cotação        Serviço FIPE
       |                     |
       v                     v
Repositórios            Cache FIPE
       |                     |
       v                     v
PostgreSQL          Provider Manager
                             |
                     +-------+-------+
                     |               |
                     v               v
                 Parallelum      BrasilAPI
```

O frontend não deve acessar diretamente APIs externas de negócio.

As operações sensíveis devem ser executadas no servidor.

## 4. Organização do código

Estrutura sugerida:

```text
src/
├── app/
│   ├── (auth)/
│   │   └── login/
│   ├── (dashboard)/
│   │   ├── inicio/
│   │   ├── negociacoes/
│   │   ├── cotacoes/
│   │   └── configuracoes/
│   └── proposta/
│       └── [token]/
│
├── components/
│   ├── ui/
│   ├── layout/
│   └── shared/
│
├── features/
│   ├── auth/
│   ├── clientes/
│   ├── veiculos/
│   ├── negociacoes/
│   ├── cotacoes/
│   ├── propostas/
│   └── configuracoes/
│
├── lib/
│   ├── supabase/
│   ├── validations/
│   └── utils/
│
├── server/
│   ├── actions/
│   ├── services/
│   ├── providers/
│   │   └── fipe/
│   └── repositories/
│
└── types/
```

A estrutura pode evoluir conforme necessidade real, sem criar camadas artificiais.

## 5. Banco de dados

O PostgreSQL será a fonte de verdade dos dados persistentes.

### Entidades operacionais

- profiles ou usuarios.
- clientes.
- veiculos.
- negociacoes.
- cotacoes.
- cotacao_planos.
- cotacao_plano_servicos.
- cotacao_plano_adicionais.
- propostas.

### Entidades comerciais

- regionais.
- regional_ufs.
- bases.
- base_regionais.
- categorias.
- servicos.
- adicionais.
- planos.
- plano_regionais.
- plano_regional_servicos.
- plano_regional_adicionais.
- tabelas_preco.
- faixas_preco.
- faixa_preco_planos.
- listas_veiculos e tabelas auxiliares.

Os nomes definitivos devem seguir uma convenção consistente no banco.

### Relacionamentos importantes

- Um cliente pode possuir várias negociações.
- Um veículo pode participar de várias negociações.
- Uma negociação pertence a um vendedor.
- Uma negociação pode possuir várias cotações.
- Uma cotação possui seus próprios planos e respectivos serviços e adicionais.
- Uma cotação pode possuir zero ou uma proposta.
- Uma cotação fora da tabela não gera proposta.

A UF de circulação e o valor FIPE pertencem ao contexto da cotação/negociação conforme o modelo de domínio adotado, preservando sempre os valores históricos no snapshot.

## 6. Motor de cotação

O motor deve ser uma camada independente.

Responsabilidades:

- Receber dados normalizados.
- Aplicar regras comerciais.
- Determinar regional.
- Selecionar tabela vigente.
- Identificar categoria.
- Encontrar faixa FIPE.
- Determinar planos disponíveis.
- Calcular mensalidades.
- Calcular adesão.
- Calcular participação.
- Aplicar adicionais.
- Aplicar cupons.
- Retornar resultado estruturado.

O motor não deve:

- Consultar APIs FIPE.
- Acessar cache.
- Realizar chamadas HTTP.
- Conhecer componentes de interface.
- Depender de sessão de usuário.
- Persistir diretamente dados.

A entrada deve conter o valor FIPE em centavos, independentemente da origem.

### Regras de cálculo

Seguir integralmente `docs/requisitos/playbook.md`.

Os dados comerciais devem vir de `docs/requisitos/dados.json`.

Todos os cálculos monetários devem utilizar inteiros em centavos.

Percentuais devem utilizar pontos-base quando aplicável.

Arredondamento de meio centavo para cima.

Datas comerciais devem utilizar o formato `AAAA-MM-DD`.

## 7. Persistência e snapshot

A gravação da cotação deve preservar um retrato imutável do resultado calculado.

O cálculo ocorre na camada de serviço e a persistência deve garantir atomicidade.

Uma RPC PostgreSQL pode ser utilizada para gravar a cotação e seus relacionamentos em uma única transação.

A RPC não deve duplicar as regras comerciais do motor.

O snapshot deve conter os dados necessários para reconstruir a apresentação histórica da cotação, inclusive:

- Dados do veículo.
- Valor FIPE.
- Código FIPE.
- Referência mensal.
- Provedor.
- Origem do valor.
- Dados da tabela comercial utilizada.
- Planos.
- Serviços.
- Adicionais.
- Valores originais e finais.
- Plano escolhido.

Depois da gravação, não atualizar a cotação em função de alterações nas configurações ou em dados externos.

## 8. Integração FIPE

### 8.1 Provedores

O sistema utiliza:

**Principal:** Parallelum.

Base:

`https://fipe.parallelum.com.br/api/v2`

**Fallback:** BrasilAPI.

Base:

`https://brasilapi.com.br/api/fipe`

Cada API deve possuir um adaptador próprio.

Os adaptadores encapsulam:

- URLs.
- Rotas.
- Parâmetros.
- Formatos de resposta.
- Tratamento de erros.
- Conversão de tipos.

Nenhuma tela ou regra comercial deve conhecer detalhes específicos dos provedores.

### 8.2 Fluxo de seleção

O fluxo de seleção é:

1. Tipo de veículo.
2. Marca.
3. Modelo.
4. Ano/modelo.
5. Detalhes e preço.

O vendedor escolhe nomes e descrições. Os códigos necessários para as requisições são mantidos pelo sistema.

### 8.3 Referência mensal

A referência mensal deve ser obtida automaticamente.

O sistema deve selecionar a referência mais recente disponível e manter a mesma referência durante o fluxo de seleção.

O vendedor não informa a referência.

A referência deve fazer parte da identificação das consultas de preço e do snapshot da cotação.

Se o provedor de fallback não conseguir consultar a mesma referência, o sistema não deve utilizar silenciosamente um valor de outra referência.

### 8.4 Códigos de navegação

As APIs consultam dados da mesma base FIPE. Os códigos de marca, modelo e ano tendem a coincidir.

O sistema pode reutilizar esses códigos entre os provedores quando compatíveis.

Não manter duplicação de identificadores sem necessidade.

Os adaptadores devem continuar independentes porque as rotas, parâmetros e formatos das APIs são diferentes.

Quando houver divergência ou incompatibilidade, o sistema deve validar a seleção antes de executar o fallback.

### 8.5 Contrato normalizado

O serviço FIPE deve retornar uma estrutura padronizada.

Exemplo conceitual:

```ts
export type FipeVehicleType =
  | "carro"
  | "moto"
  | "caminhao";

export type FipeProviderName =
  | "parallelum"
  | "brasilapi"
  | "manual";

export interface FipeVehicle {
  code?: string;
  brand: string;
  model: string;
  modelYear: number;
  fuel?: string;
  fuelAcronym?: string;
  vehicleType: FipeVehicleType;
  priceInCents: number;
  referenceCode?: string;
  referenceMonth?: string;
  source: FipeProviderName;
  origin: "api" | "manual";
}
```

A estrutura definitiva deve ser ajustada às respostas reais dos provedores.

O preço deve ser convertido para centavos inteiros antes de chegar ao motor de cotação.

### 8.6 Estratégia de fallback

Fluxo:

1. Consultar Parallelum.
2. Se houver falha técnica, tentar BrasilAPI.
3. Reutilizar os códigos FIPE de navegação quando compatíveis.
4. Consultar a mesma referência mensal.
5. Validar veículo, ano, combustível e preço.
6. Normalizar a resposta.
7. Se os dois provedores falharem, permitir valor manual.

Tratamento de erros:

- Timeout: tentar fallback.
- Falha de rede: tentar fallback.
- HTTP 429: tentar fallback.
- HTTP 5xx: tentar fallback.
- HTTP 404: avaliar se o veículo ou ano não existe naquela consulta; verificar divergência com o outro provedor quando pertinente.
- HTTP 400: revisar parâmetros; não repetir cegamente uma requisição inválida.
- Resposta inválida: registrar falha e tentar alternativa.

Um 404 isolado não comprova que o veículo não existe na FIPE.

### 8.7 Cache FIPE

O cache deve ser uma camada independente dos adaptadores e centralizada no serviço FIPE.

Objetivos:

- Evitar requisições repetidas.
- Reduzir latência.
- Reduzir consumo dos limites dos provedores.
- Reutilizar listas entre usuários e negociações.

Dados armazenáveis:

- Referências.
- Marcas.
- Modelos.
- Anos.
- Detalhes e preços FIPE.

As chaves devem ser determinísticas e conter os parâmetros relevantes da consulta.

Exemplos:

```text
fipe:references

fipe:brands:carros:340

fipe:models:carros:21:340

fipe:years:carros:21:7540:340

fipe:details:carros:21:7540:2020-5:340
```

Os códigos e valores são exemplos ilustrativos.

A referência mensal deve integrar a chave das consultas de preço.

### 8.8 Política de expiração

Valores iniciais sugeridos:

| Dados | TTL inicial |
|---|---:|
| Referências | 24 horas |
| Marcas | 7 dias |
| Modelos | 7 dias |
| Anos | 7 dias |
| Detalhes e preços | 24 horas |

Os prazos devem ser configuráveis.

O sistema deve identificar novas referências e evitar apresentar preços antigos como atuais.

Não armazenar respostas de erro como resultados válidos.

Respostas inválidas ou incompletas não devem contaminar o cache.

### 8.9 Tecnologia de cache

No MVP, utilizar os mecanismos de cache disponíveis no Next.js.

Não introduzir Redis ou outro serviço externo sem necessidade comprovada.

A implementação deve considerar:

- Deploy serverless.
- Compartilhamento entre usuários.
- Reutilização entre instâncias.
- Expiração.
- Invalidação.
- Concorrência em consultas simultâneas.

Não depender exclusivamente de memória local de uma instância.

Se o cache nativo não oferecer compartilhamento suficiente no ambiente de produção, avaliar uma solução persistente compartilhada como evolução técnica.

### 8.10 Entrada manual

Quando ambos os provedores falharem, permitir informar manualmente o valor FIPE.

O valor deve:

- Ser validado.
- Ser convertido para centavos.
- Ter origem registrada como manual.
- Não receber um provedor fictício.
- Preservar o código e a referência apenas quando efetivamente conhecidos.

## 9. FIPE e motor de cotação

O motor recebe somente dados normalizados.

Ele não deve saber se o preço veio da Parallelum, BrasilAPI, cache ou entrada manual.

A origem e a referência FIPE são metadados da cotação, não regras de cálculo.

O cache nunca pode alterar uma cotação já gravada.

## 10. Autenticação e autorização

Utilizar Supabase Auth.

O acesso interno exige autenticação.

O banco deve aplicar Row Level Security.

Políticas:

- Vendedor acessa somente suas negociações e cotações.
- Administrador acessa todas.
- Visitante acessa somente proposta pública pelo token.
- Configurações comerciais exigem permissão administrativa.

Toda operação sensível deve validar autorização no servidor e no banco.

Nunca confiar apenas em verificações feitas no frontend.

Segredos devem permanecer em variáveis de ambiente.

A chave de serviço do Supabase nunca deve ser exposta no navegador.

## 11. Propostas públicas

A proposta deve ser acessada por token seguro.

A rota pública não pode expor consultas gerais do banco.

O servidor deve validar o token e retornar somente os dados necessários da proposta.

A apresentação deve utilizar o snapshot, sem recalcular a cotação.

A validade é calculada conforme a regra comercial: data da cotação + 7 dias.

## 12. Validações

Utilizar Zod para validar entradas.

Utilizar React Hook Form para formulários complexos.

Validar dados novamente no servidor.

Dinheiro em centavos inteiros.

Datas em `AAAA-MM-DD`.

Não confiar em valores enviados pelo navegador para cálculos comerciais.

## 13. Testes

### Unitários

- Regras do motor de cotação.
- Identificação de categoria.
- Identificação de faixa.
- Cálculo de mensalidade.
- Cálculo de participação.
- Descontos.
- Adicionais.
- Arredondamentos.
- Normalização FIPE.
- Conversão de preços.
- Tratamento de erros dos provedores.
- Chaves e expiração do cache.

### Integração

- Consulta Parallelum.
- Consulta BrasilAPI.
- Fallback.
- Referência mensal.
- Reutilização do cache.
- Entrada manual.
- Persistência do snapshot.
- Autorização e RLS.

Os testes do motor devem utilizar os dez casos de conferência do `dados.json` e casos adicionais de borda.

Os testes de regras comerciais não devem depender de disponibilidade externa das APIs.

## 14. Deploy e ambiente

- Desenvolvimento local com Next.js.
- Supabase gerenciado.
- Deploy na Vercel.
- Variáveis de ambiente fora do Git.
- Supabase CLI opcional para migrações e desenvolvimento.
- Docker Compose próprio não é necessário inicialmente.

## 15. Decisões e limites

- Monólito modular.
- Sem backend Node separado.
- Sem Prisma inicialmente.
- Sem Redis inicialmente.
- Sem versionamento global de configurações por copy-on-write no MVP.
- Lista de veículos importada e somente leitura.
- Motor de cotação isolado.
- Snapshot imutável.
- Cache independente do motor.
- Integração FIPE isolada por adaptadores.

Novas camadas, serviços ou infraestrutura precisam demonstrar necessidade real antes de serem introduzidos.