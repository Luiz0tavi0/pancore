# AGENTS.md — Pancore

## 1. Contexto do projeto

Pancore é um sistema de gestão de negociações e emissão de cotações para proteção veicular.

O sistema permite cadastrar clientes e veículos, consultar FIPE, calcular planos conforme regras comerciais, gerar propostas e acompanhar negociações.

A aplicação utiliza:

- Identidade interna: Pancore.
- Seguradora fictícia: Vértice Proteção Veicular.
- Assinatura: Proteção para seguir em frente.

O objetivo é entregar um MVP funcional, seguro e fiel aos requisitos do teste.

## 2. Fontes de verdade

Os arquivos de requisitos são:

- `docs/requisitos/playbook.md`
- `docs/requisitos/dados.json`
- `docs/requisitos/manual-do-teste-motor-de-cotacoes.pdf`

O `playbook.md` define as regras comerciais.

O `dados.json` contém os dados comerciais e os casos de conferência.

O PDF apresenta o contexto visual e funcional do teste.

Não invente regras comerciais.

Não substitua valores do arquivo de dados por valores presumidos.

Em caso de divergência, priorize as regras detalhadas do playbook e os dados oficiais fornecidos.

A documentação em `docs/produto`, `docs/arquitetura` e `docs/design` organiza as decisões do projeto, mas não pode contradizer os arquivos de requisitos.

## 3. Controle de escopo

O projeto deve permanecer dentro do MVP definido.

Regras:

- Não implementar funcionalidades extras sem autorização.
- Não ampliar o escopo por iniciativa própria.
- Não criar abstrações sem necessidade.
- Não adicionar dependências sem justificativa.
- Não introduzir infraestrutura adicional sem necessidade comprovada.
- Não presumir que uma tarefa foi executada.
- Não modificar regras comerciais para simplificar implementação.
- Não remover requisitos existentes.

Sugestões de melhoria devem ser apresentadas separadamente.

Não implementar sugestões sem autorização explícita.

## 4. Stack obrigatória

- Next.js com App Router.
- React.
- TypeScript.
- Node.js.
- pnpm.
- Tailwind CSS 4.
- shadcn/ui.
- Lucide React.
- Inter.
- Supabase.
- PostgreSQL.
- Supabase Auth.
- Row Level Security.
- Supabase JS.
- Zod.
- React Hook Form.

Utilizar Server Actions, Route Handlers e serviços server-side do Next.js.

Não criar backend Node separado no MVP.

Não introduzir Prisma sem necessidade comprovada.

## 5. Organização do código

Manter separação clara entre:

- App Router.
- Componentes.
- Features.
- Serviços.
- Repositórios.
- Providers.
- Validações.
- Tipos.

Estrutura de referência:

```text
src/
├── app/
├── components/
├── features/
├── lib/
├── server/
│   ├── actions/
│   ├── services/
│   ├── providers/
│   │   └── fipe/
│   └── repositories/
└── types/
```

Responsabilidades:

- `app`: rotas e composição de páginas.
- `components`: componentes compartilhados.
- `features`: funcionalidades organizadas por domínio.
- `lib`: utilitários, clientes e validações compartilhadas.
- `server/actions`: ações executadas no servidor.
- `server/services`: regras de aplicação.
- `server/providers`: integrações externas.
- `server/repositories`: acesso aos dados persistidos.
- `types`: tipos compartilhados.

Não colocar regras comerciais em componentes de interface.

## 6. Regras gerais de código

- TypeScript com tipagem explícita.
- Evitar `any`.
- Preferir funções pequenas e com responsabilidade única.
- Evitar duplicação.
- Validar dados externos.
- Tratar erros explicitamente.
- Não expor segredos.
- Não misturar lógica de interface e regras de negócio.
- Não criar dependências circulares.
- Não colocar chamadas externas diretamente em componentes.
- Não confiar em valores enviados pelo navegador.
- Executar lint, typecheck e testes pertinentes após alterações.

## 7. Regras monetárias e datas

Dinheiro deve ser armazenado e calculado em centavos inteiros.

Exemplo:

```ts
const amountInCents = 4465600;
```

Não utilizar ponto flutuante para cálculos monetários.

Utilizar operações inteiras e funções específicas para arredondamento.

O arredondamento de meio centavo deve ser para cima conforme o playbook.

Percentuais de participação devem utilizar pontos-base quando aplicável.

Datas comerciais devem utilizar o formato:

`AAAA-MM-DD`

Evitar conversões de data que alterem o dia por causa de fuso horário.

## 8. Motor de cotação

O motor deve ser independente de:

- Interface.
- Next.js.
- Supabase.
- APIs FIPE.
- Cache.
- Sessão do usuário.

Deve receber dados normalizados e retornar resultados estruturados.

Implementar exatamente as regras de `docs/requisitos/playbook.md`.

Não simplificar regras de:

- Regional.
- Base.
- Tabela vigente.
- Categoria.
- Lista de veículos.
- Correspondência de versão e família.
- Ano mínimo.
- Faixa FIPE.
- Teto.
- Planos.
- Adesão.
- Participação.
- Serviços.
- Adicionais.
- Conflitos.
- Cupom.
- Arredondamento.

O motor não consulta a FIPE.

O motor recebe o valor FIPE em centavos e os dados necessários para calcular.

## 9. Dados comerciais

Importar os dados de `docs/requisitos/dados.json`.

A lista de veículos deve ser importada e permanecer somente leitura no MVP.

Não criar CRUD administrativo para essa lista.

As configurações comerciais editáveis devem seguir o escopo definido no produto.

Não criar valores comerciais fictícios para preencher lacunas.

## 10. Integração FIPE

### 10.1 Provedores

Utilizar:

- Parallelum como provedor principal.
- BrasilAPI como fallback.

Parallelum:

`https://fipe.parallelum.com.br/api/v2`

BrasilAPI:

`https://brasilapi.com.br/api/fipe`

Cada provedor deve possuir adaptador independente.

Os adaptadores são responsáveis por:

- Construção das URLs.
- Parâmetros.
- Chamadas HTTP.
- Timeout.
- Tratamento de status HTTP.
- Validação das respostas.
- Conversão dos formatos externos.

Não espalhar URLs ou formatos específicos das APIs pelo frontend.

### 10.2 Fluxo de consulta

A seleção deve seguir:

1. Tipo.
2. Marca.
3. Modelo.
4. Ano/modelo.
5. Detalhes e preço.

O vendedor não deve informar códigos internos das APIs.

Os códigos são obtidos e mantidos pelo sistema.

### 10.3 Códigos FIPE

As APIs consultam dados da mesma base FIPE.

Os códigos de marca, modelo e ano tendem a coincidir.

Reutilizar os códigos entre os provedores quando compatíveis.

Não duplicar conjuntos de identificadores sem necessidade.

Não presumir que rotas e parâmetros são idênticos.

Os adaptadores devem traduzir as diferenças de cada API.

Quando houver divergência de identificação, validar a correspondência antes de utilizar o fallback.

### 10.4 Referência mensal

A referência deve ser obtida automaticamente.

O vendedor não deve informar a referência mensal.

Utilizar a referência mais recente disponível.

Manter a mesma referência durante o fluxo de seleção e consulta do veículo.

A referência deve integrar as consultas de preço e ser registrada na cotação.

Não aceitar silenciosamente preço de referência diferente durante o fallback.

### 10.5 Normalização

Criar contrato interno único para os dados FIPE.

O contrato deve contemplar:

- Tipo.
- Código FIPE.
- Marca.
- Modelo.
- Ano/modelo.
- Combustível.
- Sigla do combustível, quando disponível.
- Valor em centavos.
- Código da referência.
- Mês da referência.
- Provedor.
- Origem do valor.

Converter valores monetários externos para centavos inteiros.

Exemplo:

`R$ 44.656,00` = `4_465_600` centavos.

A conversão deve possuir testes unitários.

Não utilizar ponto flutuante para dinheiro.

### 10.6 Fallback

Ordem:

1. Parallelum.
2. BrasilAPI.
3. Entrada manual, se ambas falharem.

Tentar fallback em situações como:

- Timeout.
- Falha de rede.
- HTTP 429.
- HTTP 5xx.
- Resposta inválida.

HTTP 404 não significa automaticamente indisponibilidade técnica.

Avaliar se o veículo ou ano não existe naquela consulta.

Quando pertinente, consultar o segundo provedor para verificar divergência.

HTTP 400 exige revisão dos parâmetros.

Não repetir cegamente uma requisição inválida.

### 10.7 Cache FIPE

Implementar cache centralizado no serviço FIPE, acima dos adaptadores.

O cache deve ser independente dos provedores.

Armazenar respostas válidas de:

- Referências.
- Marcas.
- Modelos.
- Anos.
- Detalhes e preços.

O cache deve ser reutilizado entre usuários e negociações.

As chaves devem ser determinísticas e baseadas nos parâmetros da consulta.

Incluir referência mensal nas chaves de preço.

Exemplos:

```text
fipe:references
fipe:brands:carros:340
fipe:models:carros:21:340
fipe:years:carros:21:7540:340
fipe:details:carros:21:7540:2020-5:340
```

Os valores são ilustrativos.

### 10.8 Expiração

TTL inicial sugerido:

- Referências: 24 horas.
- Marcas: 7 dias.
- Modelos: 7 dias.
- Anos: 7 dias.
- Detalhes e preços: 24 horas.

Os TTLs devem ser configuráveis.

As listas de navegação podem ser reutilizadas por mais tempo que os preços.

O sistema deve detectar novas referências e impedir que preços de referências antigas sejam apresentados como atuais.

Não armazenar erros HTTP como resultados válidos.

Não armazenar respostas inválidas ou incompletas.

### 10.9 Tecnologia de cache

Utilizar o mecanismo de cache do Next.js no MVP.

Não introduzir Redis sem necessidade comprovada.

Considerar que a aplicação pode executar em ambiente serverless.

Não depender exclusivamente da memória de uma única instância para compartilhamento de cache.

Se o mecanismo utilizado não oferecer compartilhamento suficiente em produção, avaliar uma solução compartilhada posteriormente.

Não implementar infraestrutura adicional sem autorização.

### 10.10 Entrada manual

Se os dois provedores falharem, permitir informar manualmente o valor FIPE.

Registrar:

- Valor em centavos.
- Origem manual.
- Código FIPE, quando conhecido.
- Referência, quando conhecida.

Não inventar provedor ou referência para valores manuais.

## 11. Cache e snapshot

O cache é temporário e serve apenas para reutilizar respostas externas.

O snapshot é persistente e representa a cotação efetivamente emitida.

Nunca depender do cache para exibir uma cotação antiga.

Nunca recalcular uma cotação histórica usando dados FIPE atuais.

Nunca atualizar um snapshot devido a expiração, invalidação ou atualização do cache.

## 12. Snapshot e persistência

A cotação deve ser gravada como snapshot imutável.

Preservar:

- Identificação da cotação.
- Data e hora.
- Usuário responsável.
- Cliente.
- Veículo.
- Valor FIPE.
- Código FIPE.
- Referência mensal.
- Provedor.
- Origem.
- Regional.
- Tabela.
- Categoria.
- Faixa.
- Adesão.
- Participação.
- Planos.
- Serviços.
- Adicionais.
- Valores originais e finais.
- Cupom.
- Plano escolhido.

A gravação deve ser atômica.

Pode utilizar RPC PostgreSQL para persistir a cotação e os relacionamentos em uma transação.

A RPC não deve duplicar as regras do motor.

## 13. Segurança e permissões

Utilizar Supabase Auth.

Aplicar Row Level Security.

Vendedor:

- Acessa somente suas negociações.
- Acessa somente suas cotações.

Administrador:

- Acessa todas as negociações e cotações.
- Acessa configurações administrativas.

Visitante:

- Acessa somente uma proposta pública pelo token.

Não confiar apenas em verificações do frontend.

Validar permissões no servidor e no banco.

Nunca expor a chave de serviço do Supabase no navegador.

Nunca versionar arquivos `.env` com segredos.

## 14. Propostas

A proposta deve utilizar os dados do snapshot.

Não recalcular preços na abertura.

O acesso público deve ser por token seguro.

Não expor endpoints que permitam consultar propostas arbitrárias.

Cotações fora da tabela não geram proposta.

A proposta deve funcionar em aba anônima e em celular.

## 15. Interface e identidade

Pancore é a identidade interna.

Vértice Proteção Veicular é a identidade externa das propostas.

Paleta:

- Azul petróleo: `#14283F`.
- Azul institucional: `#245B83`.
- Verde: `#20A68A`.
- Fundo: `#F5F7FA`.
- Superfície: `#FFFFFF`.
- Texto auxiliar: `#64748B`.
- Bordas: `#E2E8F0`.
- Danger: `#DC2626`.
- Warning: `#F2B84B`.
- Success: `#16A34A`.

Fonte: Inter.

Utilizar Tailwind CSS 4 e shadcn/ui.

Centralizar tokens em `globals.css`.

A proposta deve ter aparência de documento comercial.

## 16. Formulários

Utilizar React Hook Form e Zod quando apropriado.

Validar dados no servidor.

A seleção FIPE deve ser progressiva.

Alterar tipo, marca ou modelo deve limpar os campos dependentes.

Exibir estados de carregamento, erro e ausência de resultados.

O vendedor não deve informar manualmente a referência mensal.

Permitir entrada manual do valor FIPE quando os provedores falharem.

Todo botão deve executar uma ação real.

## 17. Testes obrigatórios

### Motor

Testar os dez casos de conferência de `dados.json`.

Adicionar testes para:

- Limites das faixas.
- Teto.
- Correspondência de família.
- Correspondência de versão.
- Ano mínimo.
- Planos indisponíveis.
- Adicionais conflitantes.
- Cupons.
- Arredondamentos.
- Veículos fora da tabela.

### FIPE

Testar:

- Consulta de marcas.
- Consulta de modelos.
- Consulta de anos.
- Consulta de detalhes.
- Conversão de valores.
- Normalização.
- Referência mensal.
- Fallback.
- Erros 404, 429 e 5xx.
- Timeout.
- Entrada manual.
- Cache HIT.
- Cache MISS.
- Expiração.
- Separação por referência.
- Reutilização de respostas.

Testes unitários não devem depender da disponibilidade das APIs externas.

Utilizar mocks ou respostas controladas.

### Persistência e segurança

Testar:

- Gravação atômica.
- Imutabilidade do snapshot.
- Permissões de vendedor.
- Permissões de administrador.
- Acesso público à proposta.
- Bloqueio de acesso indevido.

## 18. Qualidade e execução

Após alterações relevantes:

- Executar lint.
- Executar typecheck.
- Executar testes pertinentes.
- Verificar build quando aplicável.

Não afirmar que testes passaram sem executá-los.

Não afirmar que uma funcionalidade está pronta sem verificar sua implementação.

Não remover código funcional sem justificativa.

## 19. Git e documentação

Manter commits claros e objetivos.

Os commits devem ter Codex ou Claude como autor ou coautor, conforme o requisito do teste.

Atualizar documentação quando decisões técnicas forem alteradas.

Não documentar funcionalidades como concluídas antes da implementação.

Não criar documentação redundante.

## 20. Limites técnicos

Não introduzir sem autorização:

- Redis.
- Backend separado.
- Prisma.
- Arquitetura de microsserviços.
- Filas.
- Event sourcing.
- Versionamento global de configuração por copy-on-write.
- Integrações comerciais externas adicionais.
- Funcionalidades fora do escopo do MVP.

Preferir a solução mais simples que preserve segurança, consistência e manutenibilidade.

## 21. Comunicação durante o desenvolvimento

Ao executar tarefas:

1. Entender o requisito.
2. Identificar os arquivos envolvidos.
3. Respeitar as fontes de verdade.
4. Implementar somente o escopo solicitado.
5. Testar o que foi alterado.
6. Informar objetivamente o que foi feito.
7. Informar testes executados e resultados.
8. Informar limitações ou pendências.

Quando houver ambiguidade que impeça uma implementação correta, fazer uma pergunta direta.

Não presumir decisões comerciais.

Não implementar sugestões sem autorização explícita.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
