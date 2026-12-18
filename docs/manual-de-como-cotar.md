# Manual de utilização --- Pancore Motor de Cotações

Este manual explica o fluxo operacional para cadastrar uma negociação,
simular os planos, salvar uma cotação e compartilhar a proposta com o
cliente.

## 1. Acessar o sistema

1.  Abra o endereço do Pancore disponibilizado pela equipe.
2.  Entre com seu usuário e senha.
3.  Após a autenticação, acesse a área de **Negociações** para iniciar
    ou acompanhar atendimentos.

> O acesso às áreas administrativas é restrito aos usuários autorizados.
> Não compartilhe sua senha.

## 2. Criar uma negociação

1.  Acesse **Negociações**.
2.  Inicie uma **Nova negociação**.
3.  Preencha os dados do cliente:
    -   Nome;
    -   Celular/WhatsApp;
    -   E-mail, quando disponível.
4.  Preencha os dados do veículo:
    -   Placa, quando disponível;
    -   Tipo do veículo;
    -   Marca;
    -   Modelo;
    -   Ano/modelo;
    -   Estado (UF) onde o veículo circula;
    -   Valor FIPE.
5.  Confira os dados e salve o cadastro.

**Atenção ao estado de circulação:** a regional usada no cálculo é
determinada pela UF em que o veículo circula, não necessariamente pelo
endereço do cliente ou pela localização da base do vendedor. A base do
vendedor também precisa atender à regional correspondente.

## 3. Informar o veículo e o valor FIPE

Quando disponível, utilize a consulta FIPE para localizar marca, modelo,
ano e valor do veículo.

1.  Selecione o tipo do veículo.
2.  Consulte a marca, o modelo e o ano/modelo.
3.  Confira se a versão selecionada corresponde ao veículo informado
    pelo cliente.
4.  Confira o valor retornado.

Se a consulta FIPE estiver indisponível ou não retornar o veículo,
informe o valor manualmente, utilizando uma referência válida.

O valor FIPE deve ser conferido antes de simular a cotação, pois ele
influencia a faixa de preço e a participação em evento.

## 4. Simular a cotação

Com os dados do cliente e do veículo preenchidos:

1.  Informe a data da cotação, quando o sistema solicitar.
2.  Confirme a base responsável.
3.  Confira a UF de circulação.
4.  Execute a simulação.

O motor identifica a regional, seleciona a tabela vigente na data
informada, identifica a categoria do veículo e procura a faixa
correspondente ao valor FIPE.

Se o veículo estiver dentro das condições comerciais, o sistema
apresenta os planos disponíveis e seus valores.

### O que conferir nos resultados

Para cada plano, confira:

-   Nome do plano;
-   Serviços incluídos;
-   Mensalidade;
-   Adesão;
-   Participação em evento;
-   Adicionais disponíveis;
-   Necessidade de rastreador, quando aplicável.

A mensalidade apresentada é calculada a partir da tabela comercial, dos
adicionais selecionados e do cupom permitido. Ela não deve ser alterada
manualmente.

## 5. Ajustar a proposta comercial

Depois de analisar os planos disponíveis:

1.  Selecione o plano desejado pelo cliente.
2.  Marque somente os adicionais oferecidos para aquele plano.
3.  Confira o preço de cada adicional.
4.  Se houver cupom autorizado, aplique o percentual disponível: 5%, 10%
    ou 15%.
5.  Se houver negociação da adesão, informe o valor combinado permitido
    pelo sistema.
6.  Revise os valores finais antes de salvar.

**Importante:**

-   Os adicionais aumentam a mensalidade do plano ao qual foram
    vinculados.
-   Adicionais incompatíveis não podem ser utilizados juntos.
-   O cupom altera a mensalidade, não a adesão nem a participação.
-   A adesão combinada fica registrada separadamente da adesão original.
-   A participação em evento segue a regra da faixa do veículo.

## 6. Veículo fora da tabela

Nem todo veículo terá planos disponíveis.

O sistema pode retornar uma cotação fora da tabela, por exemplo, quando:

-   O veículo não possui cobertura na lista comercial;
-   O ano/modelo não atende ao mínimo permitido;
-   A categoria não possui faixa de preço;
-   O valor FIPE ultrapassa o teto da categoria.

Nesses casos, o resultado informa o motivo. A cotação fora da tabela
também pode ser registrada, mas não apresenta planos ou valores de
mensalidade.

Não tente contornar a regra alterando a categoria ou reduzindo
artificialmente o valor FIPE. Confira os dados informados e, se
estiverem corretos, siga a orientação comercial da operação.

## 7. Salvar a cotação e gerar a proposta

Quando os dados e as condições estiverem revisados:

1.  Confira novamente o cliente e o veículo.
2.  Confira o plano escolhido e os adicionais.
3.  Revise mensalidade, adesão e participação.
4.  Acione a opção de salvar/gerar cotação.
5.  Aguarde a confirmação da operação.

Após salvar com sucesso:

-   A cotação recebe um número sequencial;
-   Os dados e valores são registrados como um retrato imutável;
-   Uma proposta pública é criada;
-   A negociação que estava em **Novo lead** avança para **Cotação**.

**Não repita o salvamento sem verificar o resultado da primeira
tentativa.** Se houver demora ou mensagem de erro, consulte o histórico
de cotações antes de tentar novamente.

### Por que a cotação não pode ser editada depois?

A cotação salva preserva as condições comerciais utilizadas naquele
momento. Alterações futuras nas tabelas, planos ou adicionais não
modificam o documento já emitido.

Se for necessário alterar as condições, faça uma nova cotação. Não
considere a proposta antiga como atualizada automaticamente.

## 8. Compartilhar a proposta com o cliente

Depois de salvar, abra a proposta gerada e confira:

-   Identificação do cliente;
-   Dados do veículo;
-   Valor FIPE;
-   Planos e serviços;
-   Mensalidade;
-   Adesão;
-   Participação em evento;
-   Data de validade;
-   Identificação e contato do vendedor.

A proposta possui acesso público por link, sem exigir que o cliente
entre no sistema.

1.  Copie o link público da proposta.
2.  Envie ao cliente pelo WhatsApp ou pelo canal de atendimento
    utilizado.
3.  Oriente o cliente a abrir o link para consultar as condições.

A proposta é válida até a data da cotação acrescida de sete dias. Após
esse prazo, será necessário verificar as condições comerciais e emitir
uma nova cotação, se aplicável.

## 9. Acompanhar a negociação no funil

A negociação pode ser acompanhada pelas etapas:

  -----------------------------------------------------------------------
  Etapa                               Significado
  ----------------------------------- -----------------------------------
  **Novo lead**                       Cliente cadastrado, ainda sem
                                      cotação salva.

  **Cotação**                         Cotação registrada e proposta
                                      pública criada.

  **Em negociação**                   Vendedor está conduzindo a
                                      negociação com o cliente.

  **Venda**                           Negociação concluída com sucesso.

  **Perdida**                         Negociação encerrada sem venda.
  -----------------------------------------------------------------------

O salvamento da cotação faz a passagem de **Novo lead** para **Cotação**
automaticamente. A passagem para **Em negociação** é realizada
manualmente pelo vendedor. As etapas finais devem refletir o resultado
real do atendimento.

Ao marcar uma negociação como perdida, informe o motivo solicitado pelo
sistema.

## 10. Consultar cotações anteriores

Acesse **Cotações** para localizar os registros já gerados.

Utilize as informações disponíveis na listagem para identificar a
cotação desejada. Abra o registro para consultar os dados salvos e
acessar a proposta correspondente.

Lembre-se: o histórico representa o que foi cotado na data de emissão.
Não use uma cotação antiga como referência de preço atual sem realizar
uma nova simulação.

## 11. Dúvidas e situações comuns

### A consulta FIPE não funciona

Confira a conexão e tente novamente mais tarde. Se necessário, informe
manualmente o valor FIPE correto.

### O sistema informa que a UF é obrigatória

Preencha o estado onde o veículo circula. A UF é necessária para
determinar a regional quando a base atende mais de uma regional.

### O sistema informa que a regional não é atendida pela base

Confira a UF e a base selecionada. Se os dados estiverem corretos,
solicite orientação ao administrador.

### Não aparece nenhum plano

Confira marca, modelo, ano, tipo do veículo e valor FIPE. O veículo pode
não estar coberto, não possuir faixa aplicável ou não ter plano
disponível naquela condição.

### O valor calculado parece incorreto

Não altere o valor manualmente para forçar o resultado. Confira a data
da cotação, UF, base, veículo, valor FIPE, plano, adicionais e cupom. Se
a divergência continuar, encaminhe os dados da simulação à equipe
responsável.

### A proposta não abre

Confirme se o link foi copiado por completo e se ainda está dentro da
validade. Se o problema persistir, consulte a cotação no sistema e
solicite suporte.

### O salvamento apresentou erro

Verifique se a cotação foi criada no histórico antes de tentar
novamente. Isso evita gerar ações duplicadas e facilita a identificação
do problema.

## 12. Boas práticas

-   Confira os dados do cliente antes de iniciar a cotação.
-   Utilize a UF real de circulação do veículo.
-   Confira cuidadosamente a versão e o ano/modelo.
-   Não estime o valor FIPE quando houver uma referência disponível.
-   Explique ao cliente a diferença entre mensalidade, adesão e
    participação.
-   Confira todos os adicionais antes de aplicar o cupom.
-   Compartilhe somente o link da proposta correta.
-   Consulte o histórico antes de repetir uma operação.
-   Não prometa condições diferentes das registradas na proposta.

------------------------------------------------------------------------

**Pancore --- Motor de Cotações**

Manual operacional. As telas e os nomes dos comandos podem variar
conforme a versão publicada do sistema.
