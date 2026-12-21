# Escopo do MVP — Pancore

## 1. Visão do produto

O Pancore é um sistema de gestão de negociações e emissão de cotações para proteção veicular.

O sistema permite que vendedores cadastrem clientes e veículos, consultem valores FIPE, calculem planos conforme regras comerciais, gerem propostas e acompanhem negociações em um funil comercial.

A operação utiliza a identidade visual da plataforma Pancore e a marca fictícia da seguradora Vértice Proteção Veicular.

**Assinatura da seguradora:** Proteção para seguir em frente.

## 2. Objetivo do MVP

Entregar um sistema funcional que permita realizar o fluxo completo:

1. Autenticar um usuário.
2. Criar uma negociação.
3. Cadastrar ou selecionar um cliente.
4. Cadastrar ou selecionar um veículo.
5. Consultar ou informar o valor FIPE.
6. Calcular os planos disponíveis conforme as regras comerciais.
7. Ajustar adicionais, cupom e adesão.
8. Salvar a cotação como registro histórico imutável.
9. Gerar uma proposta pública.
10. Acompanhar a negociação até venda ou perda.

O sistema deve funcionar de verdade. Não são aceitos protótipos, dados fixos para simular funcionalidades ou botões sem ação.

## 3. Perfis de acesso

### Administrador

- Acessa todas as negociações e cotações.
- Consulta negociações de todos os vendedores.
- Acessa as configurações comerciais.
- Gerencia os dados operacionais permitidos.
- Consulta o funil comercial completo.

### Vendedor

- Acessa somente suas próprias negociações e cotações.
- Cria e acompanha negociações.
- Cadastra e reutiliza clientes e veículos conforme as permissões.
- Realiza cotações.
- Gera propostas.
- Atualiza o andamento de suas negociações.

### Visitante da proposta

- Não precisa de login.
- Acessa somente a proposta pública por meio de um link com token.
- Não pode acessar o painel interno, outras propostas ou informações administrativas.

## 4. Negociações

A negociação representa uma oportunidade comercial e relaciona:

- Cliente.
- Veículo.
- Vendedor responsável.
- Base de atendimento.
- Estado de circulação.
- Histórico de cotações.
- Proposta, quando existir.
- Etapa do funil.

Um cliente e um veículo podem ser reutilizados em negociações diferentes.

Uma negociação pode possuir várias cotações históricas.

Cada cotação é independente e imutável depois de gravada.

### Etapas do funil

- Novo lead.
- Cotação.
- Em negociação.
- Venda.
- Perdida.

O cadastro inicia em `novo_lead`. Abrir a tela de cotação e simular valores mantém a etapa atual. A primeira gravação bem-sucedida de uma cotação com proposta muda a etapa para `cotacao` na mesma transação. Um resultado fora da tabela fica registrado sem proposta e sem alteração de etapa.

O vendedor avança manualmente de `cotacao` para `em_negociacao` e registra a venda ao fechar o negócio. Uma negociação ainda aberta pode ser encerrada como `perdida` com o motivo informado.

## 5. Cadastro de clientes

Campos:

- Nome.
- Celular.
- E-mail.

O cadastro deve permitir reutilização do cliente em novas negociações.

## 6. Cadastro de veículos e consulta FIPE

Campos do veículo:

- Placa.
- Tipo.
- Marca.
- Modelo.
- Ano/modelo.
- Valor FIPE.
- UF de circulação.

A placa pode ser armazenada conforme a necessidade operacional, sem substituir os dados de identificação do veículo.

### Seleção do veículo

A seleção deve ser progressiva:

1. Tipo de veículo.
2. Marca.
3. Modelo.
4. Ano/modelo.

As opções de marca, modelo e ano são carregadas dinamicamente pelas APIs FIPE.

O vendedor seleciona nomes e descrições. Os códigos técnicos utilizados nas requisições são administrados pelo sistema.

### Provedores FIPE

- Principal: Parallelum.
- Fallback: BrasilAPI.

A integração deve permitir consultar marcas, modelos, anos e detalhes do veículo.

Os dois provedores consultam dados da mesma referência FIPE. Os códigos de navegação podem ser compartilhados quando compatíveis, mas as diferenças de rotas e parâmetros devem ser tratadas pelos adaptadores.

### Referência mensal

A referência mensal deve ser obtida automaticamente.

O vendedor não deve informar manualmente a referência.

O sistema deve utilizar a referência mais recente disponível e manter a mesma referência durante o fluxo de seleção e consulta do veículo.

Se não for possível manter a mesma referência no fallback, o sistema não deve utilizar silenciosamente um preço de outro mês.

### Cache FIPE

As respostas válidas das consultas devem ser armazenadas e reutilizadas entre usuários e negociações.

O cache deve contemplar:

- Referências disponíveis.
- Marcas.
- Modelos.
- Anos.
- Detalhes e valores FIPE.

Os dados de navegação podem ter validade maior que os dados de preço.

Os preços devem ser identificados pela referência mensal correspondente.

O cache é um recurso interno de desempenho e não uma funcionalidade administrativa ou comercial visível ao vendedor.

### Fallback e preenchimento manual

Se a Parallelum falhar tecnicamente, o sistema deve tentar a BrasilAPI.

Se ambas falharem, deve permitir o preenchimento manual do valor FIPE.

Quando o valor for informado manualmente, a origem deve ser registrada como manual.

O sistema deve armazenar:

- Código FIPE, quando disponível.
- Valor em centavos.
- Referência mensal.
- Mês de referência.
- Provedor utilizado.
- Origem do valor: API ou manual.

## 7. Motor de cotação

O motor de cotação deve seguir integralmente as regras descritas em `docs/requisitos/playbook.md` e os dados de `docs/requisitos/dados.json`.

O cálculo recebe:

- Data da cotação.
- Base.
- UF de circulação.
- Tipo de veículo.
- Marca.
- Modelo.
- Ano/modelo.
- Valor FIPE em centavos.
- Plano escolhido, quando aplicável.
- Adicionais marcados.
- Cupom.
- Adesão negociada.

O motor deve determinar:

- Regional.
- Tabela vigente.
- Categoria do veículo.
- Faixa FIPE.
- Planos disponíveis.
- Serviços.
- Adicionais.
- Mensalidades.
- Adesão.
- Participação.
- Descontos.

### Regras obrigatórias

- Regional determinada pela UF de circulação.
- Base precisa atender à regional.
- Selecionar a tabela vigente na data da cotação.
- Quando houver mais de uma tabela válida, utilizar a de maior data de vigência.
- Tipo de veículo determina as categorias possíveis.
- Caminhão segue diretamente para a categoria caminhão.
- Veículos são identificados conforme as regras de normalização e correspondência do playbook.
- Versão exata tem prioridade sobre família.
- Ano mínimo deve ser respeitado.
- Faixas FIPE são inclusivas nas duas extremidades.
- Valor acima do teto não pode ser cotado pelo teto.
- Planos dependem da faixa e da regional.
- Adesão vem da faixa ou do padrão da tabela.
- Participação pode ser fixa ou percentual sobre FIPE.
- Percentuais devem utilizar pontos-base e arredondamento de meio centavo para cima.
- Adicionais somam na mensalidade.
- Adicionais conflitantes não podem ser selecionados juntos.
- Cupom permitido: 5%, 10% ou 15%.
- Cupom incide sobre mensalidade mais adicionais.
- Adesão e participação não recebem desconto.
- Mensalidade não pode ser editada manualmente.
- Adesão pode ser negociada por plano.

O motor deve ser independente dos provedores FIPE e do cache.

### Testes de conflito entre adicionais

Além dos testes com os dados oficiais de `dados.json`, criar fixtures sintéticas isoladas para testar a regra R21.

Requisitos:

1. Criar pelo menos dois adicionais fictícios, A e B, configurados como incompatíveis por `conflita_com`.
2. Confirmar que A e B podem ser selecionados individualmente.
3. Confirmar que a seleção conjunta retorna `adicionais_conflitantes`.
4. Repetir o teste invertendo a ordem de seleção.
5. Testar combinações com três ou mais adicionais, incluindo adicionais compatíveis.
6. Confirmar que conflitos são avaliados por plano, e não entre planos diferentes.
7. Confirmar que adicional gratuito também participa da validação de conflitos.
8. Confirmar que adicionais não oferecidos continuam seguindo a regra R19.
9. Não modificar `dados.json` para criar artificialmente conflitos.
10. Não inventar novas regras comerciais. As fixtures devem servir somente para verificar o comportamento definido pela R21.

Os testes sintéticos devem ser identificados separadamente dos casos oficiais de conferência.

Ao finalizar, apresentar os resultados dos testes oficiais e dos testes sintéticos.

### Veículos fora da tabela

Quando um veículo não puder ser cotado, o sistema deve gravar a cotação sem planos e com o motivo correspondente.

Exemplos de motivos:

- Veículo não coberto.
- Ano não coberto.
- Acima do teto.
- Categoria sem faixa.
- Sem plano disponível.

A ausência de cobertura não deve impedir o registro da negociação.

## 8. Cotações

Uma negociação pode possuir várias cotações.

Cada cotação deve preservar o resultado calculado no momento da geração.

A cotação deve registrar:

- Número sequencial.
- Data e hora.
- Usuário responsável.
- Cliente.
- Veículo.
- Base.
- UF de circulação.
- Regional.
- Tabela.
- Faixa.
- Categoria.
- Valor FIPE.
- Código FIPE, quando disponível.
- Referência mensal e mês de referência.
- Provedor e origem do valor FIPE.
- Adesão original e final.
- Participação.
- Planos disponíveis.
- Serviços.
- Adicionais e seus preços.
- Adicionais marcados.
- Mensalidade original.
- Cupom.
- Mensalidade final.
- Plano escolhido.

O snapshot deve ser imutável.

Alterações futuras nas tabelas comerciais, serviços, adicionais, dados FIPE ou cache não podem modificar cotações anteriores.

Para uma nova negociação de valores, deve ser gerada uma nova cotação.

## 9. Propostas

Cada cotação pode possuir zero ou uma proposta.

Cotações fora da tabela não geram proposta.

A proposta deve:

- Ter link público com token seguro.
- Abrir sem login.
- Funcionar em celular.
- Exibir a identidade visual da Vértice Proteção Veicular.
- Apresentar cliente e veículo.
- Apresentar valor FIPE.
- Exibir planos, mensalidades e serviços.
- Exibir adesão e participação.
- Identificar o plano escolhido.
- Informar validade de sete dias após a data da cotação.
- Exibir nome e contato do vendedor.

A proposta deve apresentar os dados do snapshot, sem recalcular valores na abertura.

## 10. Configurações comerciais

O administrador pode gerenciar:

- Regionais e UFs.
- Bases e regionais atendidas.
- Serviços.
- Adicionais e preços.
- Planos.
- Composição de planos por regional.
- Tabelas de preço.
- Vigências.
- Faixas de preço.
- Mensalidades.
- Regras comerciais relacionadas.

A lista de veículos deve ser importada e permanecer somente leitura no MVP.

## 11. Segurança

- Login obrigatório para áreas internas.
- Supabase Auth para autenticação.
- Row Level Security para autorização dos dados.
- Vendedor acessa somente suas negociações e cotações.
- Administrador pode acessar todas.
- Visitante acessa somente proposta pública pelo token.
- Segredos não podem ser expostos no navegador.
- Chaves de serviço não podem ser utilizadas no frontend.
- Validações devem ocorrer no servidor.

## 12. Fora do escopo do MVP

Não implementar sem autorização:

- Aplicativo mobile nativo.
- Integração com WhatsApp para envio automático.
- Assinatura eletrônica.
- Gateway de pagamento.
- Emissão de boletos.
- Integrações com seguradoras reais.
- CRM avançado.
- BI ou dashboards analíticos complexos.
- Redis ou infraestrutura externa de cache sem necessidade comprovada.
- Versionamento global das configurações comerciais por copy-on-write.
- Histórico de preços FIPE além do necessário para a consulta atual.
- CRUD administrativo da lista de veículos FIPE.

## 13. Critérios de aceite

- Login funcional.
- Permissões aplicadas no banco.
- Cadastro e reutilização de clientes e veículos.
- Consulta FIPE funcional com fallback.
- Cache de consultas FIPE funcional.
- Referência mensal automática.
- Possibilidade de informar FIPE manualmente.
- Motor de cotação correto.
- Os dez casos de conferência devem bater ao centavo.
- Cotações imutáveis.
- Cotação fora da tabela gravada com motivo.
- Proposta pública funcional.
- Proposta responsiva.
- Funil de negociação funcional.
- Configurações comerciais funcionais.
- Aplicação publicada.
- Repositório público.
- Manual curto de utilização.
- Usuários de teste por perfil.
- Commits com Codex ou Claude como autor ou coautor.

## 14. Fontes de verdade

Os requisitos comerciais e os casos de conferência são definidos por:

- `docs/requisitos/playbook.md`
- `docs/requisitos/dados.json`
- `docs/requisitos/manual-do-teste-motor-de-cotacoes.pdf`

Este documento define o escopo do produto, mas não substitui as regras comerciais originais.

Em caso de divergência, os arquivos de requisitos prevalecem.

Novas funcionalidades ou alterações de escopo precisam de autorização explícita.