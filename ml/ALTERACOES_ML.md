# Alterações no componente de Data Analytics e Machine Learning

## 1. Objetivo

Este documento registra as correções realizadas nos notebooks e nos módulos Python do projeto, destacando o problema encontrado, a alteração implementada e sua fundamentação técnica.

O trabalho foi deliberadamente limitado a:

- **Etapa 5 — Noelumen:** processamento dos dados, indicadores financeiros, inteligência da carteira e validação do serviço Python;
- **Etapa 6.1 — Fluxo 1:** reaproveitamento do detector de fraudes original, incluindo carregamento do modelo, das features e da base original.

Não foram implementadas alterações nos Fluxos 2, 3 e 4 da Etapa 6.1, novos modelos, novos algoritmos, endpoint de fraude ou integração com o backend Java.

## 2. Referências utilizadas

| Referência | Aplicação nas alterações |
|---|---|
| `cookbook - projeto final.pdf`, p. 13 e 34 | Separação entre experimentação em notebooks e código reutilizável em `ml/src/`. |
| `cookbook - projeto final.pdf`, p. 64 | Versionamento das dependências necessárias à reprodução do treinamento e da execução dos modelos. |
| `cookbook - projeto final.pdf`, p. 71–73 | Processamento dos dados, fórmulas dos indicadores, consolidação da carteira e validação do serviço Python. |
| `cookbook - projeto final.pdf`, p. 74 | Carregamento dos artefatos originais, identificação das features, reutilização do pré-processamento e validação das previsões na base original. |
| `cookbook - projeto final.pdf`, p. 19–20 | Contrato de indicadores, períodos permitidos, data de referência e cobertura histórica conhecida. |
| `cookbook - projeto final.pdf`, p. 52–55 | Identificação das contas, padronização das categorias e natureza econômica das movimentações. |
| `cookbook - projeto final.pdf`, p. 108–110 | Fórmulas dos indicadores, períodos equivalentes e representação de informações indisponíveis. |
| `pandas_aula.ipynb`, células 90–92 | Conversão e filtragem de datas. |
| `pandas_aula.ipynb`, células 102–107 | Agrupamentos e agregações com Pandas. |
| `pandas_aula.ipynb`, células 122–127 | Atribuição e transformação controlada de dados. |
| `Pandas analisando o dinheiro de um banco.pdf`, p. 38–39 | Uso de `groupby` e agregações para construir indicadores. |
| `Pandas analisando o dinheiro de um banco.pdf`, p. 48 | Fluxo de leitura, inspeção, limpeza, transformação, análise e entrega. |
| `scikit_learn_aula.ipynb`, células 25–29 | Compatibilidade das features utilizadas durante a inferência. |
| `scikit_learn_aula.ipynb`, células 66–72 | Persistência e carregamento dos artefatos de Machine Learning. |
| `scikit_learn_resumo.ipynb`, células 36–40 | Alinhamento das colunas de inferência e uso de Joblib. |

As fórmulas econômicas específicas não foram retiradas dos notebooks didáticos. Elas seguem o cookbook; os materiais de Pandas fundamentam as operações utilizadas para implementá-las e validá-las.

## 3. Resumo das alterações

| Arquivo | Alteração principal |
|---|---|
| `ml/src/indicadores_financeiros.py` | Correção de zero observado, saldos, regularidade dos recebimentos, parcelas e distribuição de recursos. |
| `ml/src/processamento_dados.py` | Padronização das categorias com acentos no mesmo ponto de processamento utilizado pela API. |
| `ml/src/main.py` | Uso efetivo da cobertura histórica recebida pelo endpoint. |
| `ml/notebooks/06_indicadores_financeiros.ipynb` | Correção de datas e contas, melhoria dos caminhos e inclusão de testes com resultados conhecidos. |
| `ml/notebooks/05_deteccao_fraudes.ipynb` | Correção dos caminhos dos artefatos e da base original na Etapa 6.1 — Fluxo 1. |
| `ml/requirements.txt` | Substituição de `httpx` por `httpx2`, exigido pelo `TestClient` da versão do Starlette utilizada. |

## 4. Detalhamento e fundamentação

### 4.1. `ml/src/indicadores_financeiros.py`

#### 4.1.1. Distinção entre zero observado e informação indisponível

**Problema**

Quando um cliente possuía despesas, mas nenhuma entrada efetiva, o cálculo retornava:

- `entradas = NaN`;
- `resultado_financeiro = NaN`.

O mesmo comportamento ocorria para clientes sem pagamentos de parcelas.

**Alteração**

A função `_sum_by_client` passou a distinguir duas situações:

- cliente com dados no período, mas sem movimentações daquela natureza: resultado igual a zero;
- cliente sem dados suficientes no período: resultado mantido como `NaN`.

Consequentemente, uma despesa isolada de 100 passa a produzir:

```text
entradas = 0
saidas = 100
resultado_financeiro = -100
```

**Fundamentação**

O cookbook determina que indicadores indisponíveis sejam representados por `null`, mas define entradas e saídas como somas das receitas e despesas efetivas. Em um período observado, a ausência de receitas efetivas representa soma zero, e não falta de informação.

Essa distinção evita tanto a atribuição artificial de zero a históricos desconhecidos quanto a transformação indevida de um resultado financeiro negativo em indisponibilidade.

#### 4.1.2. Saldo consolidado

**Problema**

O cálculo considerava somente contas com movimentação dentro da janela analisada. Uma conta com saldo conhecido, mas sem movimento recente, era excluída do patrimônio consolidado.

**Alteração**

A função `_balances` passou a utilizar o histórico disponível até a data de referência e o último saldo conhecido de cada conta identificada por:

```text
id_cliente + instituicao + numero_conta
```

**Fundamentação**

O cookbook define saldo consolidado como a soma dos últimos saldos conhecidos das contas abrangidas. A falta de movimentação recente não elimina o saldo nem a existência da conta.

#### 4.1.3. Saldo médio diário

**Problema**

A média era calculada somente entre a primeira e a última movimentação da janela, sem considerar necessariamente todos os dias do período solicitado.

**Alteração**

O cálculo passou a:

1. criar o calendário completo entre o início da janela e a data de referência;
2. utilizar o saldo anterior à primeira movimentação como posição inicial conhecida;
3. carregar o último saldo conhecido entre dias sem movimento;
4. consolidar os saldos por cliente em cada dia;
5. calcular a média sobre todos os dias da janela.

**Fundamentação**

O cookbook define saldo médio como a média dos saldos consolidados diários. Portanto, a média precisa representar os dias do período, e não somente os dias em que houve transações.

A implementação continua baseada em DataFrames e Series do Pandas, sem adicionar infraestrutura externa.

#### 4.1.4. Frequência de recebimentos recorrentes

**Problema**

O denominador era calculado por `ceil(periodo_dias / 30)`. Uma janela de 30 dias podia tocar dois meses civis e produzir frequência de 200%.

**Alteração**

A função `_receipt_stability` passou a utilizar os meses efetivamente cobertos pela janela, calculados com `pd.period_range`.

A frequência passou a ser:

```text
meses da janela com recebimentos / meses cobertos pela janela × 100
```

**Fundamentação**

O cookbook define a frequência como a proporção de meses com recebimentos recorrentes sobre o total de meses analisados. Uma proporção não pode ultrapassar 100% apenas porque a janela atravessa dois meses civis.

#### 4.1.5. Coeficiente de variação dos recebimentos

**Problema**

Meses sem recebimento eram omitidos da média e do desvio padrão, o que poderia superestimar a regularidade.

**Alteração**

Para clientes com dados no período, os meses sem recebimento passaram a ser incluídos com valor zero na série mensal. Clientes sem dados continuam com indicador indisponível.

**Fundamentação**

O cookbook determina o uso da média e do desvio padrão amostral dos recebimentos mensais. Os meses pertencentes ao período analisado precisam compor essa série, inclusive quando não há recebimento.

#### 4.1.6. Pagamentos de parcelas

**Problema**

O total de parcelas era identificado por categoria, direção e flag de transferência própria, sem exigir que a movimentação fosse uma despesa efetiva.

**Alteração**

O filtro passou a utilizar:

```python
period["eh_despesa_efetiva"] & period["categoria"].eq("parcelas")
```

**Fundamentação**

O cookbook determina que pagamentos da categoria `parcelas` integrem os indicadores de comprometimento financeiro e que as despesas efetivas respeitem a natureza econômica da movimentação. A alteração evita incluir combinações transacionais incompatíveis.

#### 4.1.7. Distribuição dos recursos por instituição

**Problema**

A distribuição utilizava somente as contas movimentadas dentro da janela, repetindo a exclusão indevida de contas sem atividade recente.

**Alteração**

A seleção dos últimos saldos por conta passou a utilizar o histórico completo disponível até a data de referência.

**Fundamentação**

A distribuição deve representar os recursos conhecidos por instituição, e não somente os recursos das contas que tiveram movimento no período.

### 4.2. `ml/src/processamento_dados.py`

**Problema**

O notebook convertia categorias com acentos, mas o módulo utilizado pela API fazia apenas `strip` e `lower`. Assim, categorias como `família` podiam ser classificadas corretamente no notebook e como não classificadas na API.

**Alteração**

Foram acrescentadas as seguintes normalizações no processamento compartilhado:

```text
transferência -> transferencia
depósito      -> deposito
família       -> familia
saúde         -> saude
educação      -> educacao
```

**Fundamentação**

O cookbook exige padronização dos atributos categóricos e compatibilidade entre os cálculos realizados nos diferentes pontos da aplicação. Centralizar a transformação reduz divergências entre notebook e serviço, seguindo o fluxo de funções reutilizáveis apresentado nos materiais de Pandas.

### 4.3. `ml/src/main.py`

**Problema**

Os campos `inicioHistoricoDisponivel` e `fimHistoricoDisponivel` eram aceitos pelo contrato, mas não participavam dos cálculos.

**Alteração**

O endpoint passou a verificar se a cobertura informada contempla:

- o período atual;
- o período anterior equivalente necessário ao cálculo das variações;
- a data de referência.

Quando a cobertura é insuficiente ou desconhecida, a resposta utiliza os campos de indicadores como `null`.

O início necessário é calculado de forma conservadora por:

```python
data_referencia - timedelta(days=2 * periodo_dias - 1)
```

**Fundamentação**

O cookbook estabelece que:

- as datas devem representar a cobertura efetivamente conhecida;
- comparações devem utilizar períodos equivalentes;
- indicadores sem dados suficientes devem ser indisponíveis;
- ausência de dados não deve ser convertida automaticamente em zero.

**Justificativa da simplificação**

A solução conservadora evita criar regras diferentes de disponibilidade para cada campo nesta etapa. Ela impede a apresentação de números incompletos como completos e mantém o fluxo mais simples para a equipe.

### 4.4. `ml/notebooks/06_indicadores_financeiros.ipynb`

#### Caminhos e módulos

Foram adicionados:

- suporte ao diretório `data/` durante a execução a partir de `ml/`;
- busca conjunta por `indicadores_financeiros.py`, `processamento_dados.py` e `main.py`;
- mensagem explícita orientando o uso do repositório no Colab.

Isso reduz falhas causadas somente pelo diretório de execução.

#### Data de referência

O filtro passou a comparar datas normalizadas, incluindo todas as movimentações do dia de referência.

O antigo filtro por timestamp podia excluir movimentações posteriores a `00:00` do próprio dia, enquanto o módulo Python as incluía.

**Fundamentação:** respeito à data de referência e consistência temporal exigidos pelo cookbook, utilizando as operações de datas apresentadas em `pandas_aula.ipynb`.

#### Identificação das contas

O agrupamento intermediário deixou de usar `conta_origem` e passou a usar `numero_conta`.

**Fundamentação:** em recebimentos, `conta_origem` pode representar a contraparte. O cookbook identifica a conta do cliente por instituição financeira e número da conta.

#### Cobertura histórica no teste HTTP

O teste deixou de derivar cobertura do mínimo e do máximo das transações do cliente.

Para o dataset sintético conhecido, passou a informar explicitamente:

```text
inicio = 2026-01-01
fim = data de referência
```

**Fundamentação:** primeira e última movimentação não equivalem necessariamente à cobertura conhecida do histórico.

#### Casos controlados

Foram incluídos pequenos DataFrames com resultados conhecidos para validar independentemente:

- entradas iguais a zero quando há somente despesas;
- resultado financeiro negativo;
- ausência de parcelas igual a zero;
- saldo consolidado de múltiplas contas;
- saldo médio sobre todos os dias da janela;
- denominador zero produzindo indisponibilidade;
- frequência de recebimentos limitada a 100%;
- coeficiente de variação em série regular.

Também foi incluído um teste HTTP para cobertura histórica insuficiente.

**Fundamentação:** o cookbook solicita validação experimental das fórmulas com pequenos conjuntos de dados. Os testes com resultados calculados manualmente detectam erros que asserts estruturais e comparações entre duas chamadas da mesma função não detectam.

### 4.5. `ml/notebooks/05_deteccao_fraudes.ipynb`

**Escopo aplicado**

Somente a Etapa 6.1 — Fluxo 1 foi alterada.

**Problema**

O notebook carregava arquivos pelo nome simples, embora estivessem organizados em `ml/data` e `ml/models`. A execução dependia de uploads ou de um diretório corrente específico.

**Alteração**

Foi adicionada uma função para localizar a estrutura `ml/` e foram corrigidos os carregamentos de:

- `modelo_fraude.joblib`;
- `colunas.joblib`;
- `transacoes_equipe_02.csv`.

**Fundamentação**

A Etapa 6.1 — Fluxo 1 exige carregar o modelo e os artefatos existentes, identificar as features, reutilizar o pré-processamento e validar previsões na base original. Os materiais de Scikit-Learn também destacam a necessidade de preservar os artefatos e a estrutura das features durante a inferência.

**Justificativa da simplificação**

A correção altera somente a localização dos arquivos. Não modifica o algoritmo, as 29 features, os hiperparâmetros, as medianas, o limiar, as métricas ou os artefatos treinados.

### 4.6. `ml/requirements.txt`

**Problema**

A execução do `TestClient` falhou porque o Starlette 1.10 utilizado no ambiente exige o pacote `httpx2`, enquanto o projeto fixava `httpx==0.29.0`.

**Alteração**

A dependência foi substituída por:

```text
httpx2==2.18.1
```

A instalação foi realizada somente na `.venv` do projeto.

**Fundamentação**

O cookbook exige que as dependências estejam versionadas de forma compatível com a reprodução e a execução dos componentes Python. A correção foi baseada no requisito declarado pela própria versão do Starlette instalada.

## 5. Fluxo de desenvolvimento adotado

O fluxo seguido foi:

1. corrigir os cálculos compartilhados;
2. adicionar pequenos exemplos com resultados conhecidos;
3. alinhar notebook e serviço Python;
4. corrigir a reprodutibilidade da Etapa 6.1 — Fluxo 1;
5. executar testes focados;
6. executar o notebook 06 integralmente em memória;
7. revisar o diff e as dependências.

Esse fluxo é simplificado porque:

- reutiliza Pandas, Scikit-Learn, FastAPI e os artefatos já existentes;
- não introduz novos algoritmos ou frameworks;
- não altera o modelo treinado;
- utiliza pequenos casos de teste antes da execução da base completa;
- mantém as alterações restritas ao escopo solicitado.

## 6. Validações executadas

| Validação | Resultado |
|---|---|
| Zero observado, resultado negativo e ausência de parcelas | Aprovado |
| Saldo consolidado com conta sem movimento na janela | Aprovado |
| Saldo médio diário do caso controlado | Aprovado |
| Frequência de recebimentos em janela que atravessa dois meses | Aprovado, limitada a 100% |
| Padronização de categoria com acento na API | Aprovado |
| Cobertura histórica insuficiente retornando indisponibilidade | Aprovado |
| Variações entre períodos equivalentes | Aprovado |
| Visões interna e consolidada da carteira | Aprovado |
| Base sintética real com 200 clientes | Aprovado, sem saldos consolidados nulos e frequência máxima de 100% |
| Notebook 06 completo em memória | Aprovado, incluindo Fluxos 1–4 e testes HTTP |
| Notebook 05 até a Etapa 6.1 — Fluxo 1 | Aprovado |
| Carga do modelo original e das 29 features | Aprovado |
| Inferências normal e suspeita na base original | Aprovado |
| JSON e sintaxe dos notebooks | Aprovado |
| Sintaxe dos módulos Python | Aprovado |
| `pip check` | Nenhuma dependência quebrada |
| `git diff --check` | Nenhum erro identificado |

O notebook 06 foi executado sem salvar outputs no arquivo. O notebook 05 foi executado somente até o limite da Etapa 6.1 — Fluxo 1, preservando as seções posteriores.

## 7. Itens fora do escopo

As seguintes atividades não fazem parte deste conjunto de alterações:

- adaptação do domínio de inferência da Etapa 6.1 — Fluxo 2;
- nova revalidação ou retreinamento do detector;
- alteração dos artefatos Joblib;
- criação de `ml/src/detector_fraudes.py`;
- criação de `POST /fraudes/prever`;
- integração dos resultados com o backend Java;
- persistência dos resultados analíticos;
- implementação de segmentação ou previsão financeira.

Esses itens devem ser tratados em etapas posteriores, mantendo a divisão entre treinamento, inferência e integração definida pelo cookbook.
