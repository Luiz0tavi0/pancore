# Design System — Pancore

## 1. Objetivo

Definir a identidade visual, os padrões de interface e os comportamentos de experiência do Pancore.

O sistema possui duas identidades visuais distintas:

- Pancore: plataforma interna de operação.
- Vértice Proteção Veicular: marca apresentada ao cliente nas propostas.

A interface deve transmitir confiança, clareza, organização e profissionalismo.

O foco principal é facilitar o trabalho do vendedor.

## 2. Identidade visual

### Pancore

Nome da plataforma: Pancore.

Personalidade:

- Profissional.
- Moderna.
- Confiável.
- Objetiva.
- Organizada.

### Vértice Proteção Veicular

Marca fictícia da seguradora utilizada nas propostas.

Assinatura:

**Proteção para seguir em frente.**

A proposta pública deve utilizar a identidade Vértice, enquanto o painel interno utiliza a identidade Pancore.

## 3. Paleta de cores

| Token | Cor | Utilização |
|---|---|---|
| Azul petróleo | `#14283F` | Navegação e identidade |
| Azul institucional | `#245B83` | Ações e elementos principais |
| Verde | `#20A68A` | Destaques e confirmação |
| Fundo | `#F5F7FA` | Fundo geral |
| Superfície | `#FFFFFF` | Cards e formulários |
| Texto auxiliar | `#64748B` | Textos secundários |
| Bordas | `#E2E8F0` | Divisores e contornos |
| Danger | `#DC2626` | Erros |
| Warning | `#F2B84B` | Alertas |
| Success | `#16A34A` | Sucesso |

As cores devem ser centralizadas em tokens CSS.

## 4. Tipografia

Fonte principal: Inter.

Hierarquia:

- Títulos de página: destaque moderado.
- Títulos de seção: consistentes.
- Texto de conteúdo: legível.
- Metadados: menores e discretos.
- Valores financeiros: destaque e alinhamento consistentes.

Evitar excesso de pesos e tamanhos diferentes.

## 5. Componentes

Utilizar shadcn/ui como base.

Biblioteca de ícones: Lucide React.

Componentes principais:

- Button.
- Input.
- Select.
- Dialog.
- Sheet.
- Card.
- Table.
- Badge.
- Tabs.
- Dropdown Menu.
- Tooltip.
- Alert.
- Skeleton.
- Form.

Todos os componentes devem respeitar os tokens do design system.

## 6. Layout interno

A aplicação deve possuir:

- Sidebar de navegação.
- Cabeçalho com contexto da página e usuário.
- Área principal de conteúdo.
- Layout responsivo.
- Hierarquia visual consistente.

A navegação deve priorizar:

- Início.
- Negociações.
- Cotações.
- Configurações.

O acesso a configurações deve respeitar as permissões do usuário.

## 7. Dashboard

O início deve apresentar informações úteis para a operação comercial.

Não introduzir dashboards analíticos complexos no MVP.

Priorizar acesso rápido às negociações e ações mais utilizadas.

## 8. Negociações

A tela de negociações deve permitir:

- Visualizar negociações.
- Identificar cliente.
- Identificar veículo.
- Identificar vendedor.
- Visualizar etapa.
- Acessar detalhes.
- Criar nova negociação.

A etapa do funil deve ser facilmente identificável.

## 9. Formulários

Os formulários devem ser objetivos e organizados por contexto.

Regras:

- Labels claros.
- Campos obrigatórios identificados.
- Mensagens de validação próximas aos campos.
- Estados de carregamento.
- Estados de erro.
- Feedback após operações concluídas.
- Botões com ações reais.
- Evitar solicitar informações que o sistema consegue obter automaticamente.

## 10. Seleção de veículo e FIPE

A seleção do veículo deve ser progressiva:

1. Tipo.
2. Marca.
3. Modelo.
4. Ano/modelo.

### Comportamento

- A lista de marcas depende do tipo.
- A lista de modelos depende da marca e do tipo.
- A lista de anos depende do modelo.
- Campos dependentes ficam desabilitados enquanto aguardam os dados necessários.
- Alterar um campo anterior limpa as seleções posteriores.
- Exibir carregamento durante consultas sem dados disponíveis em cache.
- Quando os dados estiverem em cache, apresentar as opções sem aguardar uma nova consulta externa.

### Referência mensal

A referência FIPE é obtida automaticamente.

Não deve existir campo editável de referência mensal para o vendedor.

O mês de referência deve ser apresentado como informação complementar junto ao valor FIPE.

### Apresentação do resultado

Após a seleção do ano/modelo, apresentar:

- Marca.
- Modelo.
- Ano/modelo.
- Combustível, quando disponível.
- Valor FIPE.
- Mês de referência.

O valor FIPE deve possuir destaque visual adequado.

### Origem do valor

Quando necessário, indicar discretamente se o valor veio de consulta automática ou preenchimento manual.

Não expor detalhes técnicos dos provedores na interface comum do vendedor.

### Falha de consulta

Quando os provedores não conseguirem retornar o valor, apresentar uma alternativa clara para preenchimento manual.

A falha deve ser comunicada sem bloquear desnecessariamente o fluxo da negociação.

## 11. Cotação

A tela de cotação deve organizar os resultados por plano.

Cada plano deve apresentar:

- Nome.
- Descrição.
- Mensalidade.
- Serviços.
- Adicionais disponíveis.
- Adicionais marcados.
- Adesão.
- Participação.

O plano escolhido deve ter destaque visual.

A mensalidade não pode ser editada manualmente.

A adesão pode ser ajustada conforme as regras comerciais.

O cupom deve oferecer somente os percentuais permitidos.

As atualizações dos valores devem ser claras e coerentes.

## 12. Proposta pública

A proposta deve ter aparência de documento comercial.

Deve utilizar a identidade Vértice Proteção Veicular.

Precisa apresentar:

- Identificação da proposta.
- Validade.
- Cliente.
- Veículo.
- Valor FIPE.
- Planos.
- Mensalidades.
- Serviços.
- Adesão.
- Participação.
- Plano escolhido.
- Contato do vendedor.

A proposta deve ser visualmente consistente e funcionar em dispositivos móveis.

Os dados exibidos devem vir do snapshot da cotação.

Não recalcular valores ao abrir a proposta.

## 13. Responsividade

O sistema deve funcionar em:

- Desktop.
- Tablet.
- Celular.

Priorizar a operação em desktop, sem prejudicar o uso em celular.

Tabelas podem possuir rolagem horizontal quando necessário.

Formulários devem se adaptar à largura disponível.

A proposta pública deve ser especialmente bem resolvida em telas pequenas.

## 14. Estados da interface

Todos os fluxos devem considerar:

- Carregamento.
- Sucesso.
- Erro.
- Lista vazia.
- Sem resultados.
- Acesso negado.
- Dados indisponíveis.

Utilizar Skeleton quando adequado.

Evitar telas vazias sem explicação.

## 15. Acessibilidade

- Contraste adequado.
- Labels associados aos campos.
- Navegação por teclado.
- Foco visível.
- Botões com identificação clara.
- Mensagens de erro compreensíveis.
- Não utilizar somente cores para indicar estados.

## 16. Consistência visual

Todas as telas devem compartilhar:

- Espaçamentos.
- Hierarquia tipográfica.
- Padrões de botões.
- Estados de formulário.
- Bordas.
- Raios.
- Cores.
- Comportamentos responsivos.

Evitar estilos isolados sem justificativa.

## 17. Limites do design no MVP

Não implementar sem autorização:

- Animações complexas.
- Temas adicionais.
- Personalização avançada.
- Dashboards visuais complexos.
- Construtor de propostas.
- Editor visual de documentos.
- Componentes sem utilização real.

A prioridade é uma interface funcional, consistente e profissional.