<div align="center">

  <img src="frontend/public/soreon-symbol.svg" alt="Sôreon Logo" width="70" />

  <h1>SOREON</h1>
  <h3>Inteligência Bancária</h3>

  <p>
    <em>Inteligência para compreender. Sabedoria para decidir.</em>
  </p>

  <img src="docs/assets/soreon-demonstracao.gif" alt="Demonstração da aplicação Sôreon" width="100%" />

  <hr />

  <img src="https://img.shields.io/badge/Java-21-ED8B00?style=flat-square" alt="Java" />
  <img src="https://img.shields.io/badge/Spring_Boot-4.1.3-6DB33F?style=flat-square" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square" alt="Python" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square" alt="React" />
  <img src="https://img.shields.io/badge/PostgreSQL-17-4169E1?style=flat-square" alt="PostgreSQL" />

  <p>
    <strong>Dados, inteligência artificial e estratégia para decisões financeiras.</strong>
  </p>

  <p>
    <a href="https://soreon-inteligencia-bancaria.onrender.com">
      <strong>Acesse a aplicação</strong>
    </a>
  </p>

</div>

---

- [Sobre](#sobre)
- [Desafios e oportunidades](#desafios-e-oportunidades)
- [Inteligência artificial e Machine Learning](#inteligência-artificial-e-machine-learning)
- [Inteligência aplicada ao negócio](#inteligência-aplicada-ao-negócio)
- [Perfis de acesso](#perfis-de-acesso)
- [Arquitetura e fluxo de dados](#arquitetura-e-fluxo-de-dados)
- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Organização do repositório](#organização-do-repositório)
- [Execução](#execução)
- [Segurança e autenticação](#segurança-e-autenticação)
- [Desenvolvedoras](#desenvolvedoras)

---

## Sobre

A Sôreon - Inteligência bancária é uma plataforma B2B de *Decision Intelligence*, concebida para integração ao ecossistema tecnológico de instituições financeiras. Seu propósito é transformar movimentações financeiras em conhecimento que permita compreender clientes, reconhecer sinais de risco, antecipar tendências e orientar oportunidades de relacionamento.

Mais do que apresentar números em um painel, a solução combina análise de dados, modelos de Machine Learning, critérios objetivos de negócio e inteligência artificial generativa. Cada abordagem responde a uma pergunta diferente e contribui para uma visão mais ampla da situação financeira do cliente.

A plataforma foi desenvolvida como prova de conceito funcional a partir de um desafio de aplicação de *Machine Learning* proposto pelo PagBank no bootcamp *#ElasTech*. Utiliza dados sintéticos, sem representar uma operação bancária real.

Sua identidade conceitual é fundamentada na tradição filosófica clássica, integrando os princípios de *Sophia* (sabedoria), *Ratio* (razão) e *Noesis* (compreensão intelectual), que constroem o neologismo autoral Sôreon.

Sua proposta é orientada pelo conceito aristotélico de *Phronesis* (sabedoria prática), que associa conhecimento, discernimento e capacidade de tomar decisões fundamentadas. Essa perspectiva se traduz na integração entre análise de dados, inteligência artificial e estratégia bancária, estruturada em cinco módulos de inteligência — *Logismos*, *Sagacitas*, *Kriterion*, *Iudicium* e *Euboulia* — que representam diferentes dimensões do conhecimento aplicado à tomada de decisão.

## Desafios e oportunidades

Instituições financeiras lidam diariamente com grandes volumes de dados transacionais. Entretanto, conhecer saldos, receitas e despesas não é suficiente para compreender o comportamento financeiro dos clientes, identificar vulnerabilidades ou reconhecer oportunidades de negócio.

A análise isolada dessas informações limita a capacidade de antecipar riscos, personalizar ofertas e atuar preventivamente. Esse desafio se amplia quando os recursos e as movimentações de um mesmo cliente estão distribuídos entre diferentes instituições financeiras.

A aplicação propõe transformar dados bancários em inteligência estratégica, combinando análise financeira, Machine Learning e inteligência artificial generativa para apoiar decisões mais contextualizadas, preventivas e orientadas por evidências.

| Perspectiva | Desafio de negócio | Proposta da Sôreon |
|---|---|---|
| Crescimento | Compreender a evolução financeira dos clientes. | Análise histórica e previsão financeira. |
| Prevenção | Antecipar situações de vulnerabilidade financeira. | Identificação de riscos e prioridades preventivas. |
| Segurança | Reconhecer comportamentos transacionais suspeitos. | Detecção de potenciais fraudes. |
| Relacionamento | Identificar necessidades e oportunidades individuais. | Segmentação comportamental e prioridades comerciais. |

### Uma visão integrada dos dados

Para representar diferentes realidades financeiras, a base experimental foi ampliada de 1.298 para 74.991 transações sintéticas.

| Transações | Clientes | Contas | Instituições | Histórico |
| :---: | :---: | :---: | :---: | :---: |
| **74.991** | **200** | **420** | **4** | **12 meses** |

A simulação do Open Finance permite ampliar a análise para além de uma única instituição, proporcionando uma visão consolidada do comportamento financeiro do cliente.

O conjunto possui 24 atributos e abrange janeiro a dezembro de 2026. A aplicação simula o consentimento Open Finance para distinguir a visão PagBank da visão consolidada entre instituições.

## Inteligência artificial e Machine Learning

A solução combina quatro formas de produzir e interpretar conhecimento:

| Abordagem | Pergunta respondida |
|---|---|
| Análise descritiva | O que aconteceu com as finanças do cliente? |
| Machine Learning | Que padrões existem e o que pode acontecer? |
| Regras determinísticas | Quais evidências atendem aos critérios de negócio? |
| IA generativa | Como consultar e compreender esses resultados em linguagem natural? |

### Modelos de Machine Learning

| Modelo | Aprendizado | Aplicação |
|---|---|---|
| Decision Tree | Supervisionado - classificação | Identificar transações suspeitas. |
| K-Means | Não supervisionado - agrupamento | Identificar perfis comportamentais semelhantes. |
| Linear Regression | Supervisionado - regressão | Estimar o resultado financeiro dos próximos 30 dias. |

**Decision Tree - risco transacional.** A árvore de decisão permite classificar operações a partir de características transacionais. O modelo retreinado utiliza 29 atributos de entrada e limiar de 0,5. Os alertas são indícios para investigação, não comprovação de fraude.

| Precision | Recall | F1-Score |
| :---: | :---: | :---: |
| 72,73% | 88,89% | 80,00% |

**K-Means - comportamento financeiro.** Cinco indicadores padronizados são utilizados para agrupar clientes por similaridade. Foram avaliadas configurações de dois a oito grupos; a configuração selecionada possui três agrupamentos, com Silhouette Score de 0,3473 na seleção e 0,3164 na avaliação independente. Os segmentos descrevem padrões, não categorias fixas de pessoas.

**Linear Regression - previsão financeira.** A regressão estima o resultado financeiro em um horizonte de 30 dias. A avaliação temporal compara o modelo com uma referência simples (*baseline*).

| Métrica | Baseline | Regressão linear |
|---|---:|---:|
| MAE | 3.631,07 | 3.337,11 |
| RMSE | 5.813,59 | 4.433,62 |
| R² | -0,5035 | 0,1256 |

O MAE foi reduzido em 8,10% nas 374 previsões avaliadas. O R² evidencia capacidade explicativa limitada: a previsão é um instrumento de apoio, não uma garantia de resultado.

### Pipeline de Machine Learning

```mermaid
flowchart TD
    subgraph OFF["Offline · Treinamento"]
        direction LR
        A[Dataset] --> B[Pré-processamento]
        B --> C[Treinamento]
        C --> D[Avaliação]
    end

    D --> E[(Modelos Joblib)]

    subgraph ON["Runtime · Inferência"]
        direction LR
        F[Backend Java] -->|REST| G[FastAPI]
        G --> H[Inferência]
        H -->|JSON| F
    end

    E -->|Carregamento| H
```

Os [notebooks](ml/notebooks/) concentram a experimentação. Os [modelos](ml/models/) são persistidos e carregados pelos serviços de inferência, evitando retreinamento a cada consulta.

### Inteligência artificial generativa

O assistente conversacional integra Spring AI a um LLM, permitindo a interação com dados bancários em linguagem natural. A inteligência artificial generativa é contextualizada ao domínio bancário com foco na interpretação de indicadores e resultados produzidos pelos serviços especializados e traduz informações complexas em respostas acessíveis, apoiando a compreensão dos dados e a tomada de decisões estratégicas.

| Recurso | Finalidade |
|---|---|
| System Prompt | Delimitar identidade, domínio e comportamento do assistente |
| Chat Memory | Preservar o contexto da conversa |
| Context Injection | Fornecer informações relevantes à interpretação |
| Tool Calling | Consultar operações disponibilizadas pelo backend |

Sua atuação é orientada por instruções que delimitam o escopo das respostas, direcionando a interação para questões relacionadas ao negócio e desencorajando solicitações alheias à sua finalidade. Dessa forma, a inteligência generativa atua como uma ferramenta especializada de apoio à decisão.

![Demonstração de delimitação de escopo do assistente](/docs/assets/assistente-delimitacao-escopo.png)

O LLM não substitui os cálculos financeiros, os modelos estatísticos ou a **decisão humana**. Suas respostas devem ser interpretadas criticamente.

## Inteligência aplicada ao negócio

A divisão em cinco módulos parte de fundamentos filosóficos da inteligência humana, aplicando diferentes formas de compreender, interpretar e avaliar a realidade à resolução de problemas no contexto bancário.

| Módulo | Princípio filosófico | Responsabilidade |
|---|---|---|
| **Logismos** | Raciocínio lógico e calculativo | Inteligência analítica |
| **Sagacitas** | Perspicácia e capacidade de antecipação | Inteligência preditiva |
| **Kriterion** | Fundamento racional do julgamento | Critérios analíticos |
| **Iudicium** | Discernimento e ponderação racional | Avaliação estratégica |
| **Euboulia** | Virtude da boa deliberação | Inteligência conversacional |

### Logismos · Compreender os dados

- Entradas, saídas, saldo e resultado financeiro.
- Capacidade de poupança, comprometimento das entradas e parcelas.
- Frequência e estabilidade dos recebimentos.
- Distribuição de despesas por categoria e recursos por instituição.
- Consulta histórica e visão PagBank ou consolidada mediante consentimento.

### Sagacitas · Identificar padrões e tendências

- Alertas de risco transacional por classificação de operações.
- Segmentação comportamental da carteira.
- Previsão do resultado financeiro para os próximos 30 dias.

### Kriterion · Estabelecer critérios

Centraliza parâmetros, limiares, períodos e critérios de suficiência de informações para avaliação de riscos e oportunidades. A ausência de evidência não é automaticamente interpretada como ausência de risco: os critérios podem resultar em `CONFIRMADO`, `NAO_CONFIRMADO` ou `INDETERMINADO`.

### Iudicium · Fundamentar a avaliação estratégica

Relaciona indicadores, previsões e critérios para caracterizar clientes, avaliar vulnerabilidade financeira e identificar oportunidades. As prioridades preventivas e comerciais são independentes: um cliente pode demandar acompanhamento e apresentar oportunidades simultaneamente.

### Euboulia · Interpretar o conhecimento

Assistente conversacional para consultar e interpretar informações financeiras e resultados analíticos, preservando a responsabilidade dos serviços especializados.

## Perfis de acesso

A experiência é organizada conforme as responsabilidades profissionais e as permissões definidas no backend.

| Perfil | Responsabilidade principal |
|---|---|
| Administrador | Importação, consentimento, processamento e gestão das operações. |
| Analista de riscos | Investigação de transações suspeitas e avaliação de vulnerabilidade. |
| Analista de negócios | Segmentação, oportunidades e relacionamento. |
| Gestor estratégico | Visão consolidada da carteira e acompanhamento das avaliações. |

Todos os perfis autenticados podem consultar os recursos bancários comuns autorizados e utilizar o assistente. As operações especializadas são autorizadas conforme as atribuições de cada perfil e as restrições configuradas para o ambiente de implantação.

## Arquitetura e fluxo de dados

```mermaid
flowchart TD
    U["Usuário"] <--> F["Frontend<br/>React · TypeScript"]
    F <-->|REST / JSON| B["Backend<br/>Java · Spring Boot"]

    C["Dataset<br/>CSV"] --> B

    B <-->|JPA| D[("PostgreSQL")]
    B <-->|REST / JSON| P["API analítica<br/>Python · FastAPI"]
    B <--> S["Spring AI"]

    P --> A["Indicadores<br/>Pandas"]
    P --> M["Modelos ML<br/>Scikit-learn"]
    S <-->|API| G["Groq<br/>LLM"]
```

| Componente | Responsabilidade |
|---|---|
| Frontend | Visualização, interação e comunicação com o backend. |
| Backend Java | Domínio bancário, validação, autorização, persistência e orquestração. |
| Serviço Python | Preparação dos dados, indicadores e inferência dos modelos. |
| PostgreSQL | Persistência das entidades e resultados analíticos. |
| Spring AI / Groq | Integração conversacional com o modelo de linguagem. |

O fluxo inicia com a importação do histórico financeiro. O backend organiza os dados e solicita os cálculos e inferências ao Python. Os resultados retornam ao domínio Java, onde são persistidos e relacionados aos critérios de negócio. A interface consulta os resultados pelas APIs REST.

A separação de responsabilidades permite desenvolver e testar os componentes de maneira independente. No domínio Java, `BigDecimal` preserva a representação decimal das operações monetárias; datas de referência e períodos de análise contextualizam os resultados.

## Tecnologias utilizadas

| Camada | Tecnologias |
|---|---|
| Backend | Java 21, Spring Boot, Spring MVC, Spring Data JPA, Hibernate, Bean Validation, RestClient, Maven |
| Frontend | React 19, TypeScript, Vite, Apache ECharts, HTML, CSS |
| Dados e ML | Python 3.12, Pandas, NumPy, Scikit-learn, Joblib, Jupyter Notebook |
| API analítica | FastAPI, Pydantic, Uvicorn |
| IA generativa | Spring AI, Groq |
| Persistência | PostgreSQL 17, H2 para testes |
| Segurança | Spring Security, JWT, CORS, Gitleaks |
| Infraestrutura | Docker, Docker Compose, Render |
| Qualidade e colaboração | Git, GitHub, GitHub Actions, JUnit, HTTP Client |

## Organização do repositório

```text
.
├── .github/                 
├── backend/
│   ├── src/main/java/       
│   ├── src/main/resources/  
│   ├── src/test/            
│   ├── Dockerfile
│   └── requests.http       
├── frontend/
│   ├── src/                 
│   └── public/              
├── ml/
│   ├── data/                
│   ├── models/              
│   ├── notebooks/           
│   ├── src/                 
│   ├── tests/               
│   └── Dockerfile
├── docs/assets/             
├── .env.example
├── docker-compose.yml
└── README.md
```

Documentação complementar: [notebooks](ml/notebooks/), [operacionalização de fraudes](ml/OPERACIONALIZACAO_FRAUDES.md), [requisições HTTP](backend/requests.http) e [template de Pull Request](.github/PULL_REQUEST_TEMPLATE.md).

O desenvolvimento segue o fluxo feature/* → develop → main, com integração por Pull Requests.

## Execução 

### Serviços hospedados

| Serviço | Endereço |
|---|---|
| Frontend | [Plataforma de acesso](https://soreon-inteligencia-bancaria.onrender.com) |
| Backend | [Health check](https://soreon-backend.onrender.com/actuator/health) |
| Python  | [Documentação FastAPI](https://soreon-python-api.onrender.com/docs) |

A implantação utiliza dois Web Services e um Static Site no Render, com PostgreSQL. 

A primeira requisição após inatividade pode demandar tempo adicional de inicialização.

#### Credenciais de acesso

Os usuários cadastrados simulam colaboradores de uma instituição financeira, com permissões e funcionalidades específicas de acordo com suas atribuições no ambiente corporativo.

| Perfil | Usuário | Senha |
|---|---|---|
| Administrador | `admin-username` | `admin-password` |
| Analista de riscos | `analista_riscos` | `password` |
| Analista de negócios | `analista_negocios` | `password` |
| Gestor estratégico | `gestor_estrategico` | `password` |

As operações de escrita e processamento são restringidas no ambiente hospedado, conforme descrito na seção [Segurança e autenticação](#segurança-e-autenticação).


### Setup local

Pré-requisitos: Git, Docker com Compose, Python 3.12, Node.js/npm e IntelliJ IDEA com JDK 21 (para execução Java pela IDE).

**1. Configurar o ambiente** - na raiz, em PowerShell:

```powershell
Copy-Item .env.example .env
```

Preencha as credenciais do PostgreSQL e do datasource com valores correspondentes, `JWT_SECRET` com uma chave segura, as credenciais dos quatro perfis e `GROQ_API_KEY` com uma chave válida. Mantenha `PYTHON_API_URL=http://localhost:8000`.

Para execução local com todas as funcionalidades habilitadas, mantenha:

```dotenv
DEMO_MODE=false
```

A variável `DEMO_MODE` habilita ou desabilita o modo de demonstração, restringindo operações de escrita e processamento independentemente do perfil autenticado.

**2. Inicializar o PostgreSQL**

```powershell
docker compose up -d
docker compose ps
```

**3. Inicializar o Python** - em um terminal a partir da raiz:

```powershell
cd ml
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --app-dir src --port 8000
```

**4. Inicializar o backend** - com JDK 21 configurado na IDE, execute `BackendApplication` com perfil `dev`. O perfil local utiliza `ddl-auto=update`; o perfil hospedado utiliza `validate`.

**5. Inicializar o frontend** - em outro terminal a partir da raiz:

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
```

Configure `frontend/.env` para utilizar o backend local:

```dotenv
API_PROXY_TARGET=http://127.0.0.1:8080
VITE_API_BASE_URL=
VITE_API_CONTRACT=auto
VITE_DATA_REFERENCIA=2026-11-30
```

```powershell
npm run dev
```

| Serviço local | Endereço |
|---|---|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:8080 |
| Python | http://localhost:8000/docs |
| PostgreSQL | localhost:5432 |

**6. Preparar os dados** - em uma instalação nova, autentique-se como administrador, importe a base e execute os processamentos necessários. Não repita a importação caso a base já esteja populada.

### Build e testes

Na raiz:

```powershell
python -m compileall -q ml/src
git diff --check
```

No diretório `frontend`:

```powershell
npm run build
```

Os testes Java podem ser executados pela IDE. O arquivo [requests.http](backend/requests.http) permite validar autenticação, consultas, processamento e restrições de acesso. 

Configure as credenciais correspondentes ao ambiente selecionado no HTTP Client e siga as instruções do arquivo. Execute testes de importação, processamento e alteração de dados no ambiente local.

## Segurança e autenticação

O backend utiliza Spring Security e JWT para autenticar usuários e controlar o acesso às operações conforme o perfil e a configuração do ambiente. A interface não constitui a barreira de segurança: as permissões e restrições são verificadas pelo servidor.

```mermaid
sequenceDiagram
    participant U as Usuário
    participant F as Frontend
    participant B as Backend

    U->>F: Credenciais
    F->>B: POST /api/auth/login

    alt Credenciais válidas
        B-->>F: JWT e perfil
    else Credenciais inválidas
        B-->>F: 401 Unauthorized
    end

    opt Usuário autenticado
        F->>B: Authorization Bearer JWT
        B->>B: Validar JWT

        alt Token inválido ou expirado
            B-->>F: 401 Unauthorized
        else Token válido
            B->>B: Verificar demo_mode e perfil

            alt Operação autorizada
                B-->>F: Resposta da API
            else Operação bloqueada
                B-->>F: 403 Forbidden
            end
        end
    end
```

As senhas são protegidas por hashing, e as chaves e credenciais são configuradas por ambiente. 

O CORS define as origens permitidas para requisições cross-origin, e o consentimento Open Finance condiciona o acesso à visão consolidada.

### Restrições por ambiente

A solução possui uma camada configurável de proteção das operações, centralizada no Spring Security, que permite adequar seu funcionamento ao contexto de implantação sem alterar as atribuições dos perfis corporativos.

| Configuração | Comportamento |
|---|---|
| `DEMO_MODE=false` | Funcionalidades disponíveis conforme as permissões de cada perfil. |
| `DEMO_MODE=true` | Operações de importação, processamento e alteração de dados bloqueadas pelo backend Java, independentemente do perfil autenticado. |

No ambiente hospedado, as restrições são habilitadas para preservar a integridade da base de dados, mantendo disponíveis a autenticação, as consultas, a visualização dos resultados e o assistente conversacional.

As operações protegidas retornam HTTP 403 com uma mensagem específica, distinguindo as restrições do ambiente das restrições de autorização do perfil.

Essa configuração preserva a integridade da base de dados, sem implementar mecanismos de isolamento de sessões ou rate limiting.

## Desenvolvedoras


*Desafios reais de engenharia. Uma solução construída em equipe.*


| [<img src="https://avatars.githubusercontent.com/u/154462801?v=4" width=115><br><sub>Isabela</sub>](https://github.com/isabelasiilva) | [<img src="https://avatars.githubusercontent.com/u/171888867?v=4" width=115><br><sub>Kerou</sub>](https://github.com/kerouavila) | [<img src="https://avatars.githubusercontent.com/u/92062517?v=4" width=115><br><sub>Mirian</sub>](https://github.com/MirianCr) | [<img src="https://media.licdn.com/dms/image/v2/D4D03AQFOoas8LcvvYg/profile-displayphoto-shrink_800_800/profile-displayphoto-shrink_800_800/0/1673640158171?e=1797465600&v=beta&t=BCKpwrNKjUuaL_9j7YnKLtukCQokWsMDlGC8v0wvCFg" width=115><br><sub>Natália</sub>](https://github.com/oliveiranatalia) | [<img src="https://avatars.githubusercontent.com/u/333580541?v=4" width=115><br><sub>Patrícia</sub>](https://github.com/patriciajessicabz) |
| :---: | :---: | :---: | :---: | :---: |

[![Equipe](https://img.shields.io/badge/S%C3%B4reon%20--%20Intelig%C3%AAncia%20banc%C3%A1ria-Perfis_Profissionais-303534?style=flat-square&labelColor=243B55)](https://fernandesnatalia.github.io/soreon-equipe/equipe/)

<div align="center">
  <p><strong>Sôreon - Inteligência bancária</strong></p>
  <p><em>Inteligência para compreender. Sabedoria para decidir.</em></p>
</div>