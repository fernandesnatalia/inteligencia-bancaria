# Phronesis - Inteligência Bancária

*Inteligência para compreender. Sabedoria para decidir.*

---

A existência de silos de dados financeiros entre diferentes instituições bancárias restringe a construção de uma visão consolidada do perfil financeiro dos clientes, comprometendo a identificação de padrões comportamentais, a avaliação de riscos e a identificação de oportunidades de negócio. O Open Finance estabelece mecanismos de interoperabilidade e compartilhamento consentido de dados, ampliando a disponibilidade de informações para a aplicação de técnicas de Data Analytics e Machine Learning.

A Phronesis propõe uma abordagem integrada de inteligência bancária, na qual dados transacionais, indicadores financeiros e modelos preditivos são utilizados para construir uma visão abrangente do comportamento dos clientes e subsidiar decisões estratégicas. A solução associa técnicas de Data Analytics e Machine Learning a critérios de avaliação estratégica e recursos de Inteligência Artificial Generativa.
A plataforma integra três dimensões analíticas:

- **Análise descritiva:** compreensão do comportamento financeiro a partir do histórico transacional.
- **Análise preditiva:** identificação de riscos, padrões comportamentais e tendências financeiras.
- **Avaliação estratégica:** interpretação dos resultados analíticos e preditivos mediante critérios e regras de negócio, permitindo identificar e priorizar riscos e oportunidades.

A arquitetura da solução é composta por um backend desenvolvido em Java e Spring Boot, responsável pela modelagem do domínio bancário, persistência de dados, aplicação das regras de negócio e orquestração dos serviços; API REST desenvolvida em Python e FastAPI, responsável pelo processamento analítico e pela inferência dos modelos de Machine Learning; e um assistente conversacional baseado em Large Language Models (LLMs), integrado ao backend por meio do Spring AI e da API do Groq.

## Objetivo

Construir uma visão integrada do comportamento financeiro dos clientes, utilizando dados bancários internos e informações complementares de um ambiente simulado de Open Finance.

A solução contempla cinco frentes de inteligência bancária:

- **Transaction Analytics:** análise do comportamento transacional e construção de indicadores financeiros.
- **Risk Analytics:** detecção de transações suspeitas e identificação de sinais de deterioração financeira.
- **Customer Intelligence:** segmentação de clientes e identificação de perfis comportamentais.
- **Predictive Analytics:** previsão de tendências financeiras e identificação antecipada de necessidades.
- **Conversational AI:** consulta, interpretação e contextualização dos resultados analíticos por meio de linguagem natural.

A integração dessas frentes analíticas e preditivas contribui para seis dimensões estratégicas da inteligência bancária:

- **Redução de perdas financeiras:** identificação de transações suspeitas e padrões comportamentais associados a fraudes.
- **Gestão proativa de riscos:** identificação antecipada de indicadores de deterioração financeira, subsidiando ações preventivas.
- **Conhecimento da carteira de clientes:** caracterização de perfis, comportamentos e necessidades financeiras mediante consolidação de dados e segmentação.
- **Inteligência comercial:** identificação de necessidades financeiras emergentes e oportunidades de negócio para fundamentação de estratégias comerciais.
- **Eficiência operacional:** automatização do processamento analítico e priorização de situações que demandam intervenção das equipes especializadas.
- **Data-Driven Decision Making:** integração de indicadores financeiros, resultados preditivos e análises contextualizadas para fundamentação de decisões estratégicas.

A solução atua como um sistema de suporte à decisão (Decision Support System - DSS), ampliando a capacidade analítica da instituição financeira e preservando a autonomia humana nos processos decisórios, comerciais e operacionais.

## Arquitetura da solução

A arquitetura estabelece uma separação de responsabilidades entre três núcleos de inteligência: inteligência de negócio, inteligência analítica e preditiva e inteligência conversacional.

O backend Java centraliza o domínio bancário, a persistência, as regras de negócio e a orquestração dos serviços. O componente Python concentra as operações de processamento de dados e Machine Learning, enquanto a integração com modelos de linguagem é realizada no backend por meio do Spring AI.

A comunicação entre frontend, backend Java e serviço Python utiliza APIs REST, com contratos de integração baseados em HTTP/JSON.

### Componentes arquiteturais

| Componente | Tecnologias | Responsabilidade |
|---|---|---|
| Backend | Java, Spring Boot | Gerenciamento do domínio bancário, validação de dados, regras de negócio, tratamento de exceções e orquestração dos serviços. |
| Data Analytics | Python, Pandas, NumPy | Processamento, transformação, consolidação de dados e cálculo de indicadores financeiros. |
| Machine Learning | Python, Scikit-learn, Joblib | Pré-processamento, Feature Engineering, treinamento, avaliação, persistência e inferência dos modelos. |
| Serviço de integração | FastAPI, Pydantic, Uvicorn | Disponibilização dos serviços analíticos e preditivos por meio de APIs REST. |
| Persistência | PostgreSQL, Spring Data JPA, Hibernate | Armazenamento relacional das entidades do domínio e dos resultados analíticos. |
| Generative AI | Spring AI, Groq, LLM | Processamento de linguagem natural, gerenciamento do contexto conversacional e interpretação dos resultados analíticos. |

### Diagrama de arquitetura

```mermaid
flowchart TD
    A[Frontend] <-->|REST / HTTP / JSON| B[Backend Java - Spring Boot]

    B <-->|Spring Data JPA / Hibernate| C[(PostgreSQL)]
    B <-->|REST / HTTP / JSON| D[Python API - FastAPI]

    subgraph Python
        D --> E[Data Processing]
        E --> F[Data Analytics]
        E --> G[Machine Learning]
        G --> H[Classification]
        G --> I[Clustering]
        G --> J[Regression]
    end

    B <--> K[Spring AI]
    K <-->|API| L[Groq - LLM]
```

### Arquitetura do backend

O backend adota uma arquitetura em camadas (Layered Architecture), estabelecendo a separação entre a representação do domínio, os contratos de comunicação, a lógica de negócio, o acesso aos dados e a integração com serviços externos.

| Camada | Responsabilidade |
|---|---|
| `model` | Representação das entidades e estruturas do domínio bancário. |
| `dto` | Definição dos contratos de entrada e saída das APIs. |
| `controller` | Exposição dos endpoints REST e gerenciamento das requisições e respostas HTTP. |
| `service` | Implementação das regras de negócio, casos de uso e orquestração das operações. |
| `repository` | Abstração do acesso aos dados e persistência por meio do Spring Data JPA. |
| `exception` | Definição das exceções de domínio e tratamento centralizado de erros. |
| `integration` | Comunicação com serviços Python e APIs externas. |
| `config` | Configuração dos frameworks e componentes de infraestrutura. |

### Arquitetura do componente Python

O componente Python concentra as operações de Ciência de Dados e Machine Learning, separando os processos experimentais de treinamento e avaliação dos processos de inferência disponibilizados à aplicação.

- **Data Processing:** limpeza, transformação, consolidação e preparação dos dados financeiros.
- **Exploratory Data Analysis (EDA):** investigação das distribuições, relações entre variáveis e padrões presentes nos datasets.
- **Feature Engineering:** construção e transformação dos atributos utilizados pelos modelos.
- **Model Training:** treinamento dos algoritmos de Machine Learning.
- **Model Evaluation:** avaliação comparativa de desempenho e seleção dos modelos.
- **Model Persistence:** serialização dos modelos e componentes de pré-processamento.
- **Model Inference:** execução dos modelos treinados sobre novos dados.
- **API Layer:** exposição dos serviços analíticos e preditivos por meio do FastAPI.

O componente Python não é responsável pela aplicação das regras de negócio bancárias nem pelo gerenciamento da persistência do domínio, responsabilidades centralizadas no backend Java.

## Módulos da solução

A organização funcional do Phronesis estabelece cinco módulos complementares, responsáveis pelas diferentes etapas de transformação dos dados financeiros em inteligência estratégica.

Os módulos representam divisões funcionais da aplicação, não implicando necessariamente a existência de serviços arquiteturais independentes.

| Módulo | Especialização | Fundamentação técnica |
|---|---|---|
| Noelumen | Inteligência Analítica | Data Processing e Descriptive Analytics |
| Sagacitas | Inteligência Preditiva | Supervised e Unsupervised Learning |
| Kriterion | Critérios Analíticos | Business Rules e Decision Criteria |
| Iudicium | Avaliação Estratégica | Decision Intelligence e Rule-Based Systems |
| Euboulia | Inteligência Conversacional | Generative AI e Natural Language Processing |

### Noelumen - Inteligência Analítica

A compreensão da realidade fundamenta-se na transformação de dados em conhecimento estruturado.

É responsável pela consolidação, processamento e análise descritiva dos dados financeiros.

Utiliza operações de transformação, agregação e análise de dados para construir indicadores relacionados ao comportamento transacional e à situação financeira dos clientes.

**Responsabilidades:**

- Consolidação dos dados financeiros internos e externos.
- Tratamento e transformação dos dados transacionais.
- Cálculo de indicadores financeiros.
- Análise da distribuição de receitas e despesas.
- Análise da frequência e do volume das movimentações.
- Identificação de padrões de comportamento financeiro.
- Preparação dos atributos utilizados pelos modelos de Machine Learning.

### Sagacitas - Inteligência Preditiva

A sagacidade consiste na capacidade de reconhecer padrões e antecipar possibilidades a partir das evidências disponíveis.

É responsável pela aplicação de algoritmos de Machine Learning para classificação, segmentação e previsão de comportamento financeiro.

**Abordagens computacionais:**

| Problema | Paradigma de aprendizado | Algoritmo |
|---|---|---|
| Detecção de fraudes | Supervised Learning - Binary Classification | Decision Tree |
| Segmentação de clientes | Unsupervised Learning - Clustering | K-Means |
| Previsão financeira | Supervised Learning - Regression | Linear Regression e Random Forest Regressor |

O módulo contempla o ciclo de desenvolvimento dos modelos, incluindo pré-processamento, treinamento, avaliação, seleção, persistência e inferência.

### Kriterion - Critérios Analíticos

O discernimento pressupõe critérios objetivos que permitam distinguir, classificar e interpretar evidências.

É responsável pela definição dos critérios utilizados na interpretação e avaliação dos resultados analíticos e preditivos.

Sua implementação utiliza regras determinísticas, parâmetros configuráveis, indicadores financeiros e limiares de classificação.

**Responsabilidades:**

- Definição dos limiares de classificação de risco.
- Estabelecimento dos critérios de avaliação financeira.
- Definição das condições de identificação de oportunidades.
- Estabelecimento dos critérios de suficiência dos dados.
- Definição dos parâmetros de priorização preventiva e comercial.

### Iudicium - Avaliação Estratégica

O juízo fundamentado resulta da avaliação das evidências à luz de critérios previamente estabelecidos.

É responsável pela aplicação dos critérios estabelecidos pelo Kriterion sobre os indicadores produzidos pelo Noelumen e os resultados preditivos do Sagacitas.

A avaliação estratégica combina resultados quantitativos e regras de negócio para produzir classificações e avaliações fundamentadas em evidências analíticas.

**Responsabilidades:**

- Avaliação do risco transacional.
- Avaliação do risco financeiro dos clientes.
- Identificação de sinais de deterioração financeira.
- Identificação de oportunidades de negócio.
- Priorização de situações que demandam atenção.
- Associação das avaliações às respectivas evidências analíticas.

Enquanto o Kriterion estabelece os critérios de avaliação, o Iudicium executa sua aplicação sobre os dados e resultados da plataforma.

### Euboulia - Inteligência Conversacional

A boa deliberação pressupõe a compreensão e a interpretação contextualizada do conhecimento disponível.

Módulo de Inteligência Artificial Generativa responsável pela disponibilização de uma interface conversacional para consulta, interpretação e contextualização dos dados financeiros e resultados analíticos.

A implementação utiliza Spring AI, com integração a um Large Language Model disponibilizado pelo Groq.

**Componentes técnicos:**

- **System Prompt:** definição da identidade, responsabilidades, comportamento e restrições do assistente.
- **Chat Memory:** gerenciamento do histórico e do contexto conversacional.
- **Context Injection:** fornecimento de dados financeiros e resultados analíticos pelo backend.
- **LLM Integration:** comunicação com o modelo de linguagem por meio da API do Groq.
- **Tool Calling:** integração complementar com métodos e serviços da aplicação por meio de `@Tool`.

A Euboulia utiliza os dados e resultados disponibilizados pelos demais módulos como contexto para a geração das respostas, respeitando as regras de negócio e os mecanismos de controle de acesso previstos na aplicação.

O modelo de linguagem não substitui os algoritmos de Machine Learning, os cálculos financeiros ou as regras determinísticas de avaliação.

## Tecnologias e ferramentas

### Backend Development

- Java 21
- Spring Boot
- Spring Web MVC
- Spring Data JPA
- Hibernate
- Bean Validation
- Maven

### Data Analytics e Machine Learning

- Python
- Pandas
- NumPy
- Scikit-learn
- Matplotlib
- Seaborn
- Joblib
- Jupyter Notebook
- Google Colab

### Integração entre serviços

- REST
- HTTP/JSON
- FastAPI
- Pydantic
- Uvicorn

### Generative AI

- Spring AI
- Groq
- Large Language Models (LLMs)
- System Prompt
- Chat Memory

### Banco de dados e persistência

- PostgreSQL
- SQL
- H2 Database

### Testes e qualidade

- JUnit 5
- Spring Boot Test
- GitHub Actions
- Gitleaks

### Infraestrutura e versionamento

- Docker
- Docker Compose
- Git
- GitHub

### Organização dos componentes

| Diretório | Responsabilidade |
|---|---|
| `.github/workflows/` | Workflows de integração contínua, segurança e automação de Pull Requests. |
| `backend/` | Aplicação Java, domínio bancário, APIs REST, persistência e integração com serviços externos. |
| `ml/data/` | Datasets utilizados no processamento analítico e no treinamento dos modelos. |
| `ml/models/` | Modelos treinados e componentes de pré-processamento serializados. |
| `ml/notebooks/` | Análise exploratória, experimentação, treinamento e avaliação dos modelos. |
| `ml/src/` | Código Python responsável pelo processamento analítico, inferência e exposição dos serviços. |
| `frontend/` | Interface React com dados estáticos de demonstração e contratos preparados para futura integração HTTP. |

## Frontend Sôreon

O frontend utiliza React, TypeScript e Vite. Todas as telas usam um repositório tipado de dados estáticos em `frontend/src/api.ts`; nenhum endpoint HTTP é chamado. Os tipos representam os contratos planejados para que a implementação do adaptador possa ser substituída quando as rotas estiverem disponíveis.

Com o backend e o PostgreSQL em execução, em outro terminal:

```bash
cd frontend
npm install
npm run dev
```

A interface fica disponível em `http://127.0.0.1:5173`. O acesso inicial abre o ambiente de demonstração; a tela informa que esse fluxo ainda não autentica usuários. Clientes, contas, transações, indicadores de carteira e de cliente, riscos, previsões, oportunidades e Euboulia são apresentados com dados estáticos identificados como demonstração.

As ações de carregar demonstração e recalcular indicadores simulam importação e processamento apenas no frontend. Elas não gravam dados no banco. Consultas e filtros usam os mesmos registros em memória.

Ao integrar HTTP, implemente o adaptador em `frontend/src/api.ts`, configure o proxy de desenvolvimento em `frontend/vite.config.ts` (ou `VITE_API_BASE_URL`) e valide CORS/HTTPS no ambiente publicado.