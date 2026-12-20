import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { api, authenticationRequired, inicioDoPeriodo, localDateToday, perfilDoToken } from './api';
import type { Cliente, OrigemDados, Perfil, Periodo, Transacao } from './api';
import { AdminPanel } from './AdminPanel';
import { clientIdentifier } from './clientIdentifier';
import { ApiError, apiMessage, sessionExpiredEvent, setApiToken } from './http';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ClientPicker, DataState, Forecasts, MovementComparison, OpportunityDetails,
  Opportunities, ResultStatus, RiskResult, Risks, Segmentation, dateLabel, formatCount, originLabel,} from './StrategicPanels';
import { strategicApi } from './strategicApi';
import { ApiNotice, EmptyState, Icon, Panel, ReferenceHeading, StatusPill, money, percent } from './ui';
import type { IconName } from './ui';
import { useQuery } from './useQuery';
import { PercentageBars } from './StrategicPanels';
import { chartColors, segmentationColors, financialColors } from './components/charts/BaseChart';
import { ReferenceMetrics, StrategicInsight, CompositionBar, PriorityBars,} from './StrategicPanels';
import { FinancialHistoryChart } from './components/charts/FinancialHistoryChart';
import { ExpenseParetoChart } from './components/charts/ExpenseParetoChart';
import { ResourceDistributionChart } from './components/charts/ResourceDistributionChart';
import { ForecastComparisonChart } from './components/charts/ForecastComparisonChart';
import { DistributionChart } from './components/charts/DistributionChart';

type Tela =
    | 'dashboard'
    | 'analises'
    | 'clientes'
    | 'inteligencia'
    | 'riscos'
    | 'segmentacao'
    | 'previsoes'
    | 'oportunidades'
    | 'assistente'
    | 'admin';

type Session = { perfil: Perfil; expiraEm: number | null };

type Recorte = {
  date: string;
  period: Periodo;
  origin: OrigemDados;
  inicio: string;
  fim: string;
};

type FiltersProps = Recorte & {
  setDate: (date: string) => void;
  setPeriod: (period: Periodo) => void;
  setOrigin: (origin: OrigemDados) => void;
  setInicio: (inicio: string) => void;
  setFim: (fim: string) => void;
};

type Permissions = { admin: boolean; dashboard: boolean; risk: boolean; business: boolean };

const nav: { group: string; id: Tela; label: string; icon: IconName }[] = [
  { group: 'VISÃO ESTRATÉGICA', id: 'dashboard', label: 'Panorama executivo', icon: 'home' },
  { group: 'VISÃO ESTRATÉGICA', id: 'analises', label: 'Desempenho financeiro', icon: 'trend' },
  { group: 'INTELIGÊNCIA PREVENTIVA', id: 'riscos', label: 'Riscos e fraudes', icon: 'shield' },
  { group: 'INTELIGÊNCIA COMERCIAL', id: 'segmentacao', label: 'Segmentação comportamental', icon: 'users' },
  { group: 'INTELIGÊNCIA COMERCIAL', id: 'oportunidades', label: 'Potencial comercial', icon: 'trend' },
  { group: 'INTELIGÊNCIA PREDITIVA', id: 'previsoes', label: 'Perspectivas financeiras', icon: 'trend' },
  { group: 'EXPLORAÇÃO ANALÍTICA', id: 'clientes', label: 'Base de clientes', icon: 'user' },
  { group: 'EXPLORAÇÃO ANALÍTICA', id: 'assistente', label: 'Assistente', icon: 'chat' },
  { group: 'ADMINISTRAÇÃO', id: 'admin', label: 'Administração', icon: 'settings' },
];

function permissions(perfil: Perfil): Permissions {
  const admin = perfil === 'ADMINISTRADOR';
  const dashboard = admin || perfil === 'GESTOR_ESTRATEGICO';

  return {
    admin, dashboard,
    risk: dashboard || perfil === 'ANALISTA_DE_RISCOS',
    business: dashboard || perfil === 'ANALISTA_DE_NEGOCIOS',
  };
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
      <div className={'brand ' + (compact ? 'brand-compact' : '')}>
        <div>
          <div className="brand-name">
            Soreon
            <img
                className="soreon-symbol"
                src={import.meta.env.BASE_URL + 'soreon-symbol.svg'}
                alt=""
            />
          </div>
          {!compact && <div className="brand-caption">Inteligência bancária</div>}
        </div>
      </div>
  );
}

function PagBankLogo() {
  return (
      <img
          className="pagbank-logo"
          src={import.meta.env.BASE_URL + 'pagbank-logo.svg'}
          width={158}
          height={48}
          alt="PagBank"
      />
  );
}

function Login({onEnter, expired,}: { onEnter: (session: Session, token: string | null) => void; expired: boolean; }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (pending) return;

    if (!authenticationRequired) {
      onEnter({ perfil: 'ADMINISTRADOR', expiraEm: null }, null);
      return;
    }

    const form = new FormData(event.currentTarget);
    const usuario = String(form.get('usuario') ?? '').trim();
    const senha = String(form.get('senha') ?? '');

    if (!usuario || !senha) {
      setError('Informe o usuário e a senha.');
      return;
    }

    setPending(true);
    setError('');

    try {
      const result = await api.login(usuario, senha);
      const perfil = perfilDoToken(result.token);

      if (
          !perfil ||
          result.tipoToken?.toLowerCase() !== 'bearer' ||
          !Number.isFinite(result.expiraEmSegundos) ||
          result.expiraEmSegundos <= 0
      ) {
        setError('A resposta de autenticação não contém uma sessão válida.');
        return;
      }

      onEnter(
          { perfil, expiraEm: Date.now() + result.expiraEmSegundos * 1000 },
          result.token,
      );
    } catch (reason) {
      setError(
          reason instanceof ApiError && reason.status === 404
              ? 'O login JWT ainda não está disponível nesta versão do backend.'
              : apiMessage(reason),
      );
    } finally {
      setPending(false);
    }
  }

  return (
      <main className="login-screen reference-login">
        <div className="login-layout">
          <div className="login-copy">
            <h1>
              O valor de
              <br />
              compreender.
              <br />
              <span>
              O poder de
              <br />
              decidir.
            </span>
            </h1>
            <p>Uma nova perspectiva sobre inteligência financeira, riscos e oportunidades.</p>
            <PagBankLogo />
          </div>

          <form className="login-card" onSubmit={enter}>
            <Brand compact />
            <p>Bem-vindo ao seu ambiente corporativo.</p>

            {expired && <ApiNotice>Sua sessão expirou. Entre novamente.</ApiNotice>}
            {error && <ApiNotice>{error}</ApiNotice>}

            {authenticationRequired && (
                <div className="reference-login-fields">
                  <label>
                    Usuário
                    <input name="usuario" required autoComplete="username" />
                  </label>
                  <label>
                    Senha
                    <input
                        name="senha"
                        type="password"
                        required
                        autoComplete="current-password"
                    />
                  </label>
                </div>
            )}

            <button className="reference-button login-submit" type="submit" disabled={pending}>
              {pending
                  ? 'Entrando…'
                  : authenticationRequired
                      ? 'Entrar na plataforma'
                      : 'Entrar na demonstração'}
            </button>

            {!authenticationRequired && (
                <small className="login-demo-caption">
                  Acesso sem autenticação, somente para a base sintética.
                </small>
            )}
          </form>
        </div>
      </main>
  );
}

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!session?.expiraEm) return;

    const expiration = session.expiraEm;

    const expire = () => {
      setApiToken(null);
      setSession(null);
      setExpired(true);
    };

    const timer = window.setTimeout(
        expire,
        Math.min(2_147_483_647, Math.max(0, expiration - Date.now())),
    );

    window.addEventListener(sessionExpiredEvent, expire);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(sessionExpiredEvent, expire);
    };
  }, [session]);

  if (!session) {
    return (
        <Login
            expired={expired}
            onEnter={(value, token) => {
              setApiToken(token);
              setExpired(false);
              setSession(value);
            }}
        />
    );
  }

  return (
      <Workspace
          access={permissions(session.perfil)}
          onLogout={() => {
            setApiToken(null);
            setSession(null);
          }}
      />
  );
}

function Workspace({access, onLogout,}: { access: Permissions; onLogout: () => void; }) {
  const [screen, setScreen] = useState<Tela>(
      access.dashboard ? 'dashboard' : access.risk ? 'riscos' : 'oportunidades',
  );

  const [chatClient, setChatClient] = useState<Cliente | null>(null);
  const [selectedClient, setSelectedClient] = useState<Cliente | null>(null);

  // Cada tela possui seu próprio recorte, inclusive a tela individual "inteligencia".
  // Assim, nenhuma tela acessa filtros que não foram inicializados.
  const [screenFilters, setScreenFilters] = useState<Record<Tela, Recorte>>(() => ({
    dashboard: {
      date: '',
      period: 30,
      origin: 'PAGBANK',
      inicio: '',
      fim: '',
    },
    analises: {
      date: '',
      period: 30,
      origin: 'PAGBANK',
      inicio: '',
      fim: '',
    },
    clientes: {
      date: '',
      period: 30,
      origin: 'PAGBANK',
      inicio: '',
      fim: '',
    },
    inteligencia: {
      date: '',
      period: 30,
      origin: 'PAGBANK',
      inicio: '',
      fim: '',
    },
    riscos: {
      date: '',
      period: 30,
      origin: 'PAGBANK',
      inicio: '',
      fim: '',
    },
    segmentacao: {
      date: '',
      period: 30,
      origin: 'PAGBANK',
      inicio: '',
      fim: '',
    },
    previsoes: {
      date: '',
      period: 30,
      origin: 'PAGBANK',
      inicio: '',
      fim: '',
    },
    oportunidades: {
      date: '',
      period: 30,
      origin: 'PAGBANK',
      inicio: '',
      fim: '',
    },
    assistente: {
      date: '',
      period: 30,
      origin: 'PAGBANK',
      inicio: '',
      fim: '',
    },
    admin: {
      date: localDateToday(),
      period: 30,
      origin: 'PAGBANK',
      inicio: '',
      fim: '',
    },
  }));

  useEffect(() => {
    let ativo = true;

    api.referenciaMaisRecente(30, 'PAGBANK')
        .then((referencia) => {
          if (!ativo) return;

          setScreenFilters((current) => {
            const telasComReferencia: Tela[] = [
              'dashboard',
              'analises',
              'clientes',
              'inteligencia',
              'riscos',
              'segmentacao',
              'previsoes',
              'oportunidades',
              'assistente',
            ];

            return telasComReferencia.reduce(
                (updated, tela) => ({...updated,
                  [tela]: {...updated[tela], date: referencia,},}), { ...current },);});
        })
        .catch((error: unknown) => {
          if (!ativo) return;

          console.error('Não foi possível carregar a referência mais recente:', error);

          const referencia = import.meta.env.VITE_DATA_REFERENCIA;
          if (!referencia) return;

          setScreenFilters((current) => {
            const updated = { ...current };

            for (const tela of Object.keys(updated) as Tela[]) {
              if (tela !== 'admin') {
                updated[tela] = { ...updated[tela], date: referencia };
              }
            }

            return updated;
          });
        });

    return () => {ativo = false;};
  }, []);

  const currentFilters = screenFilters[screen];

  const filters: FiltersProps = {
    ...currentFilters,
    setDate: (value) => updateScreenFilter('date', value),
    setPeriod: (value) => updateScreenFilter('period', value),
    setOrigin: (value) => updateScreenFilter('origin', value),
    setInicio: (value) => updateScreenFilter('inicio', value),
    setFim: (value) => updateScreenFilter('fim', value),
  };

  function updateScreenFilter<K extends keyof Recorte>(
      key: K,
      value: Recorte[K],
  ) {
    setScreenFilters((current) => ({
      ...current,
      [screen]: {
        ...current[screen],
        [key]: value,
      },
    }));
  }

  const { date } = currentFilters;
  const mainArea = useRef<HTMLElement>(null);

  useEffect(() => {
    mainArea.current?.scrollTo(0, 0);
  }, [screen]);

  function goToClient(client: Cliente) {
    setSelectedClient(client);
    setScreen('inteligencia');
  }

  function openChat(client: Cliente | null = null) {
    setChatClient(client);
    setScreen('assistente');
  }

  const [screenClients, setScreenClients] = useState<Partial<Record<Tela, Cliente | null>>>({});

  const selection = {
    date,
    cliente: screenClients[screen] ?? null,
    onSelect: (client: Cliente | null) => {
      setScreenClients((current) => ({
        ...current,
        [screen]: client,
      }));
    },
    onClient: goToClient,
  };

  const visibleNav = nav.filter(
      ({ id }) =>
          (id !== 'dashboard' || access.dashboard) &&
          (id !== 'admin' || access.admin) &&
          (id !== 'riscos' || access.risk) &&
          (id !== 'segmentacao' || access.business) &&
          (id !== 'oportunidades' || access.business),
  );

  const groups = [...new Set(visibleNav.map((item) => item.group))];

  return (
      <div className="app-shell reference-shell">
        <aside className="sidebar reference-sidebar">
          <div className="sidebar-top">
            <Brand />
          </div>

          <nav className="side-nav" aria-label="Navegação principal">
            {groups.map((group) => (
                <div className="nav-group" key={group}>
                  <div className="nav-label">{group}</div>

                  {visibleNav
                      .filter((item) => item.group === group)
                      .map(({ id, label, icon }) => {
                        const active =
                            screen === id || (id === 'clientes' && screen === 'inteligencia');

                        return (
                            <button
                                type="button"
                                key={id}
                                className={'nav-item ' + (active ? 'active' : '')}
                                aria-label={label}
                                aria-current={active ? 'page' : undefined}
                                onClick={() => {
                                  if (id === 'assistente') {
                                    openChat();
                                  } else {
                                    setSelectedClient(null);
                                    setScreen(id);
                                  }
                                }}
                            >
                              <Icon name={icon} size={17} />
                              <span>{label}</span>
                            </button>
                        );
                      })}
                </div>
            ))}

            <button className="nav-item" type="button" onClick={onLogout}>
              <Icon name="logout" size={17} />
              <span>Sair</span>
            </button>
          </nav>

          <div className="reference-sidebar-footer">
            <span>Uma tecnologia</span>
            <PagBankLogo />
          </div>
        </aside>

        <main className="main-area" ref={mainArea} tabIndex={0}>
          <div
              className={
                  'content-area reference-content' +
                  (screen === 'clientes' ? ' clients-content' : '')
              }
          >
            <div className="integration-context">
              Base sintética · Open Finance simulado
              {!authenticationRequired && ' · Acesso de demonstração'}
            </div>

            {screen === 'dashboard' && access.dashboard && (
                <ReferenceDashboard
                    filters={filters}
                    onChat={() => openChat()}
                    onNavigate={setScreen}
                />
            )}

            {screen === 'analises' && (
                <Analises
                    filters={filters}
                    access={access}
                    onClient={goToClient}
                    onNavigate={setScreen}
                    onChat={() => openChat()}
                />
            )}

            {screen === 'admin' && access.admin && (
                <>
                  <div className="page-heading-row">
                    <ReferenceHeading icon="settings">
                      Administração
                    </ReferenceHeading>

                    <button
                        className="assistant-access-button"
                        onClick={() => openChat()}
                    >
                      <Icon name="chat" size={17} />
                      Consultar assistente
                    </button>
                  </div>

                  <p className="live-caption">
                    Gerenciamento da base sintética e execução dos processos responsáveis pela atualização
                    das informações financeiras e estratégicas da plataforma.
                  </p>

                  <AdminPanel
                      period={currentFilters.period}
                      onProcess={(value, days) => {
                        setScreenFilters((current) => {
                          const updated = { ...current };

                          const telas = [
                            'dashboard',
                            'analises',
                            'clientes',
                            'inteligencia',
                            'riscos',
                            'segmentacao',
                            'previsoes',
                            'oportunidades',
                            'assistente',
                          ] as const;

                          telas.forEach((tela) => {
                            updated[tela] = {
                              ...updated[tela],
                              date: value,
                              ...(days !== undefined ? { period: days } : {}),
                            };
                          });

                          updated.admin = {
                            ...updated.admin,
                            date: value,
                            ...(days !== undefined ? { period: days } : {}),
                          };

                          return updated;
                        });
                      }}
                  />
                </>
            )}

            {screen === 'clientes' && (<Clientes onClient={goToClient} onChat={() => openChat()} />)}

            {screen === 'inteligencia' && selectedClient && (
                <Inteligencia
                    key={selectedClient.id}
                    cliente={selectedClient}
                    filters={filters}
                    access={access}
                    onBack={() => setScreen('clientes')}
                    onChat={openChat}
                    onUpdated={(updated) =>
                        setSelectedClient((current) =>
                            current?.id === updated.id ? updated : current,
                        )
                    }
                />
            )}

            {screen === 'riscos' && access.risk && (
                <div className="reference-page">

                  <div className="page-heading-row">
                    <ReferenceHeading icon="shield">
                      Riscos e fraudes
                    </ReferenceHeading>

                    <button
                        className="assistant-access-button"
                        onClick={() => openChat()}
                    >
                      <Icon name="chat" size={17} />
                      Consultar assistente
                    </button>
                  </div>

                  <p className="live-caption">
                    Análise das condições financeiras da carteira, fundamentação das prioridades de acompanhamento
                    e monitoramento de transações potencialmente suspeitas.
                  </p>

                  <div className="risk-date">
                    <ReferenceDate
                        date={date}
                        setDate={filters.setDate}
                    />
                  </div>

                  <Risks
                      {...selection}
                      canViewPortfolio={access.dashboard}
                  />

                </div>
            )}

            {screen === 'segmentacao' && access.business && (
                <div className="reference-page segmentation-view">

                  <div className="page-heading-row">
                    <ReferenceHeading icon="users">
                      Segmentação comportamental
                    </ReferenceHeading>

                    <button
                        className="assistant-access-button"
                        onClick={() => openChat()}
                    >
                      <Icon name="chat" size={17} />
                      Consultar assistente
                    </button>
                  </div>

                  <p className="live-caption">
                    Identificação de perfis comportamentais a partir das características financeiras dos clientes,
                    permitindo compreender a diversidade da carteira e orientar estratégias de relacionamento bancário.
                  </p>

                  <div className="risk-date">
                    <ReferenceDate date={date} setDate={filters.setDate} />
                  </div>

                  <Segmentation {...selection} />

                  <div className="panel-navigation">
                    {access.risk && (
                        <button
                            className="text-button"
                            onClick={() => setScreen('riscos')}
                        >
                          Riscos e fraudes <Icon name="arrow" size={15} />
                        </button>
                    )}

                    <button
                        className="text-button"
                        onClick={() => setScreen('oportunidades')}
                    >
                      Potencial comercial <Icon name="arrow" size={15} />
                    </button>
                  </div>

                </div>
            )}

            {screen === 'previsoes' && (
                <div className="reference-page forecast-view">

                  <div className="page-heading-row">
                    <ReferenceHeading icon="trend">
                      Perspectivas financeiras
                    </ReferenceHeading>

                    <button
                        className="assistant-access-button"
                        onClick={() => openChat(selection.cliente)}
                    >
                      <Icon name="chat" size={17} />
                      Consultar assistente
                    </button>
                  </div>

                  <p className="live-caption">
                    Análise dos resultados financeiros estimados para os próximos 30 dias,
                    considerando o relacionamento com o PagBank.
                  </p>

                  <div className="risk-date">
                    <ReferenceDate date={date} setDate={filters.setDate} />
                  </div>

                  <Forecasts
                      {...selection}
                      canViewPortfolio={access.dashboard}
                  />

                  <div className="panel-navigation">
                    <button
                        className="text-button"
                        onClick={() => setScreen('analises')}
                    >
                      Desempenho financeiro <Icon name="arrow" size={15} />
                    </button>

                    {access.risk && (
                        <button
                            className="text-button"
                            onClick={() => setScreen('riscos')}
                        >
                          Riscos e fraudes <Icon name="arrow" size={15} />
                        </button>
                    )}
                  </div>

                </div>
            )}

            {screen === 'oportunidades' && access.business && (
                <div className="reference-page commercial-view">

                  <div className="page-heading-row">
                    <ReferenceHeading icon="trend">
                      Potencial comercial
                    </ReferenceHeading>

                    <button
                        className="assistant-access-button"
                        onClick={() => openChat()}
                    >
                      <Icon name="chat" size={17} />
                      Consultar assistente
                    </button>
                  </div>

                  <p className="live-caption">
                    Identificação de oportunidades de relacionamento bancário a partir do
                    comportamento financeiro dos clientes, considerando as características
                    da carteira e a disponibilidade das evidências comerciais.
                  </p>

                  <div className="risk-date">
                    <ReferenceDate date={date} setDate={filters.setDate} />
                  </div>

                  <Opportunities {...selection} />

                  <div className="panel-navigation">
                    <button
                        className="text-button"
                        onClick={() => setScreen('segmentacao')}
                    >
                      Segmentação comportamental <Icon name="arrow" size={15} />
                    </button>

                    <button
                        className="text-button"
                        onClick={() => setScreen('previsoes')}
                    >
                      Perspectivas financeiras <Icon name="arrow" size={15} />
                    </button>
                  </div>

                </div>
            )}

            {screen === 'assistente' && (
                <>
                  <div className="integration-toolbar">
                    <ReferenceDate date={date} setDate={filters.setDate} />
                  </div>

                  <Assistente
                      key={[(chatClient?.id ?? 'carteira'), date].join(':')}
                      cliente={chatClient}
                      date={date}
                      access={access}
                      onBack={() =>
                          chatClient
                              ? goToClient(chatClient)
                              : setScreen(
                                  access.dashboard
                                      ? 'dashboard'
                                      : access.risk
                                          ? 'riscos'
                                          : 'oportunidades',
                              )
                      }
                  />
                </>
            )}
          </div>
        </main>
      </div>
  );
}

function ReferenceDate({date, setDate,}: Pick<FiltersProps, 'date' | 'setDate'>) {
  return (
      <label className="filter-control">
        <Icon name="clock" size={15} />
        <span>Referência</span>
        <input
            aria-label="Data de referência"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
        />
      </label>
  );
}

function Filters({period, setPeriod, origin, setOrigin, inicio, fim, setInicio, setFim, allowConsolidated = true,}: FiltersProps & { allowConsolidated?: boolean }) {
  return (
      <div className="filters">

        <label className="filter-control">
          <Icon name="filter" size={15} />
          <span>Período de análise</span>
          <select
              aria-label="Período de análise"
              value={period}
              onChange={(event) => setPeriod(Number(event.target.value) as Periodo)}
          >
            {[
              { value: 0, label: 'Histórico completo' },
              { value: 30, label: 'Últimos 30 dias' },
              { value: 90, label: 'Últimos 90 dias' },
              { value: 180, label: 'Últimos 180 dias' },
            ].map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>

        <label className="filter-control">
          <Icon name="calendar" size={15} />
          <span>Data inicial</span>
          <input
              type="date"
              aria-label="Data inicial do filtro"
              value={inicio}
              max={fim || undefined}
              onChange={(event) => setInicio(event.target.value)}
          />
        </label>

        <label className="filter-control">
          <Icon name="calendar" size={15} />
          <span>Data final</span>
          <input
              type="date"
              aria-label="Data final do filtro"
              value={fim}
              min={inicio || undefined}
              onChange={(event) => setFim(event.target.value)}
          />
        </label>

        <button
            type="button"
            className="text-button"
            onClick={() => {
              setInicio('');
              setFim('');
            }}
        >
          Limpar datas
        </button>

        <label className="filter-control">
          <Icon name="bank" size={15} />
          <span>Abrangência financeira</span>
          <select
              aria-label="Abrangência financeira"
              value={origin}
              onChange={(event) => setOrigin(event.target.value as OrigemDados)}
          >
            <option value="PAGBANK">Relacionamento PagBank</option>
            <option value="CONSOLIDADA" disabled={!allowConsolidated}>Visão integrada - Open Finance</option>
          </select>
        </label>
      </div>
  );
}

const institutions: Record<string, string> = {
  PAGBANK: 'PagBank',
  BANCO2: 'Banco 2',
  BANCO3: 'Banco 3',
  BANCO4: 'Banco 4',
};

function FinancialMovementBars({entradas, saidas,}: { entradas?: number | null; saidas?: number | null; }) {
  if (entradas == null || saidas == null) {
    return (
        <p className="breakdown-empty">
          Movimentação financeira indisponível.
        </p>
    );
  }

  const maximum = Math.max(entradas, saidas, 1);

  const items = [
    {
      label: 'Entradas efetivas',
      value: entradas,
      color: financialColors.income,
    },
    {
      label: 'Saídas efetivas',
      value: saidas,
      color: financialColors.expense,
    },
  ];

  return (
      <div className="financial-movement-bars">
        {items.map(item => (
            <div key={item.label}>
              <div className="overview-movement-label">
                <span>{item.label}</span>
                <strong>{money(item.value)}</strong>
              </div>

              <div className="movement-track">
                <div
                    style={{
                      width: `${item.value / maximum * 100}%`,
                      backgroundColor: item.color,
                    }}
                />
              </div>
            </div>
        ))}
      </div>
  );
}

function ReferenceDashboard({filters, onChat, onNavigate,}: { filters: FiltersProps; onChat: () => void; onNavigate: (tela: Tela) => void; }) {
  const { date, period, origin } = filters;

  const indicators = useQuery(date ? api.carteira : null, date, period, origin);
  const segmentation = useQuery(date ? strategicApi.segmentacaoCarteira : null, date);
  const preventive = useQuery(date ? strategicApi.prioridadePreventiva : null, date);
  const commercial = useQuery(date ? strategicApi.prioridadeComercial : null, date);
  const portfolioAnalysis = useQuery(date ? strategicApi.analiseCarteira : null, date);
  const alerts = useQuery(
      date ? strategicApi.alertasFraude : null,
      date ? inicioDoPeriodo(date, 30) : '',
      date,
  );

  const data = indicators.data;

  const recorte = period + ' dias · ' + (origin === 'PAGBANK'
          ? 'Relacionamento PagBank'
          : 'Visão integrada - Open Finance');

  function distribution(result: typeof preventive.data) {
    if (!result) return undefined;

    return {
      Alta: result.determinados.filter((item) => item.prioridade === 'ALTA').length,
      Média: result.determinados.filter((item) => item.prioridade === 'MEDIA').length,
      Baixa: result.determinados.filter((item) => item.prioridade === 'BAIXA').length,
      Indeterminada: result.indeterminados.length,
    };
  }

  const preventiveDistribution = distribution(preventive.data);
  const commercialDistribution = distribution(commercial.data);

  const totalPreventive = preventive.data
      ? preventive.data.determinados.length + preventive.data.indeterminados.length
      : undefined;

  const totalCommercial = commercial.data
      ? commercial.data.determinados.length + commercial.data.indeterminados.length
      : undefined;

  const preventiveCoverage =
      totalPreventive && preventiveDistribution
          ? ((totalPreventive - preventiveDistribution.Indeterminada)
          / totalPreventive) * 100
          : undefined;

  const commercialDetermined =
      commercial.data?.determinados.length;

  const commercialCoverage =
      totalCommercial && commercialDetermined != null
          ? (commercialDetermined / totalCommercial) * 100
          : undefined;

  const segmentEntries = Object.entries(
      segmentation.data?.distribuicaoSegmentos ?? {}
  ).sort((a, b) => b[1] - a[1]);

  const dominantSegment = segmentEntries[0];

  const segmentedClients =
      segmentation.data?.clientesSegmentados;

  const financialPressure = segmentEntries.find(
      ([name]) => name === 'Pressão financeira elevada'
  );

  const alertedClients = alerts.data
      ? new Set(alerts.data.map(item => item.clienteId)).size
      : undefined;

  const forecastValues = portfolioAnalysis.data?.previsoes
      .map(item => item.resultadoPrevisto)
      .filter(Number.isFinite) ?? [];

  const forecastTotal = forecastValues.length;

  const forecastNegative = forecastValues.filter(
      value => value < 0
  ).length;

  const forecastPositive = forecastValues.filter(
      value => value > 0
  ).length;

  const forecastNeutral =
      forecastTotal - forecastNegative - forecastPositive;

  const forecastAverage = forecastTotal
      ? forecastValues.reduce((sum, value) => sum + value, 0)
      / forecastTotal
      : undefined;

  const exposureComplete = portfolioAnalysis.data?.exposicoes.filter(
      item =>
          item.comprometimento != null &&
          Number.isFinite(item.comprometimento) &&
          item.resultadoFinanceiro != null &&
          Number.isFinite(item.resultadoFinanceiro)
  ) ?? [];

  const exposureAttention = exposureComplete.filter(
      item => item.comprometimento! >= 100 && item.resultadoFinanceiro! < 0
  ).length;

  const exposureCoverage = portfolioAnalysis.data?.registrosIndicadores
      ? exposureComplete.length /
      portfolioAnalysis.data.registrosIndicadores * 100
      : undefined;

  return (
      <div className="reference-page dashboard-view">
        <div className="page-heading-row">
          <ReferenceHeading icon="home">
            Panorama executivo
          </ReferenceHeading>

          <button
              className="assistant-access-button"
              onClick={onChat}
          >
            <Icon name="chat" size={17} />
            Consultar assistente
          </button>
        </div>

        <p className="live-caption">
          Desempenho financeiro, exposição a riscos e potencial comercial da carteira.
        </p>

        <Filters {...filters} />

        <Panel
            title="Desempenho financeiro da carteira"
            subtitle={recorte}
            className="reference-panel"
        >
          <DataState query={indicators} empty="Sem indicadores disponíveis para este recorte.">
            <ReferenceMetrics
                className="macro-metrics"
                items={[
                  {
                    label: 'Clientes processados',
                    value: formatCount(data?.clientesProcessados),
                    onClick: () => onNavigate('clientes'),
                  },
                  {
                    label: 'Saldo da carteira',
                    value: money(data?.saldoConsolidado),
                    accent:
                        data?.saldoConsolidado == null
                            ? undefined
                            : data.saldoConsolidado < 0
                                ? 'danger'
                                : 'lime',
                  },
                  {
                    label: 'Resultado financeiro',
                    value: money(data?.resultadoFinanceiro),
                    note: 'Entradas menos saídas',
                    accent:
                        data?.resultadoFinanceiro == null
                            ? undefined
                            : data.resultadoFinanceiro < 0
                                ? 'danger'
                                : 'lime',
                    onClick: () => onNavigate('analises'),
                  },
                ]}
            />

            <div className="financial-movement-bars">
              <h3>Movimentação financeira</h3>

              {data?.entradas != null && data?.saidas != null ? (
                  <>
                    <FinancialMovementBars
                        entradas={data.entradas}
                        saidas={data.saidas}
                    />

                    <dl className="reference-volume-summary">
                      <div>
                        <dt>Resultado financeiro</dt>

                        <dd className={
                          data.resultadoFinanceiro == null
                              ? ''
                              : data.resultadoFinanceiro < 0
                                  ? 'financial-negative'
                                  : 'financial-positive'
                        }>
                          {money(data.resultadoFinanceiro)}
                        </dd>
                      </div>

                      <div>
                        <dt>Saídas a cada R$ 100 recebidos</dt>

                        <dd>
                          {money(data.comprometimentoEntradas)}
                        </dd>
                      </div>
                    </dl>

                    <dl className="reference-volume-summary">
                      <div>
                        <dt>Saídas em relação às entradas</dt>
                        <dd>{percent(data.comprometimentoEntradas)}</dd>
                      </div>
                      <div>
                        <dt>Margem financeira</dt>
                        <dd>{percent(data.capacidadePoupanca)}</dd>
                      </div>
                    </dl>
                  </>
              ) : (
                  <p>Movimentação financeira indisponível.</p>
              )}
            </div>

            <div className="financial-insight">
              <h3>
                <Icon name="lightbulb" size={22} />
                Leitura do desempenho financeiro
              </h3>

              <div className="financial-insight-content">
                <p>
                  {data?.resultadoFinanceiro == null
                      ? 'Não há informações suficientes para interpretar o resultado financeiro do período.'
                      : data.resultadoFinanceiro < 0
                          ? `As saídas superaram as entradas, resultando em um déficit de ${money(Math.abs(data.resultadoFinanceiro))} no período.`
                          : data.resultadoFinanceiro > 0
                              ? `As entradas superaram as saídas, resultando em um superávit de ${money(data.resultadoFinanceiro)} no período.`
                              : 'As entradas e saídas apresentaram valores equivalentes, resultando em equilíbrio financeiro no período.'}

                  {' '}

                  {data?.capacidadePoupanca == null
                      ? 'A margem financeira não está disponível para este recorte.'
                      : data.capacidadePoupanca < 0
                          ? `A margem financeira negativa de ${percent(data.capacidadePoupanca)} indica que os recursos recebidos não foram suficientes para cobrir as saídas registradas.`
                          : data.capacidadePoupanca > 0
                              ? `A margem financeira positiva de ${percent(data.capacidadePoupanca)} indica que parte dos recursos recebidos permaneceu disponível após as saídas registradas.`
                              : 'A margem financeira nula indica ausência de excedente financeiro em relação às entradas.'}
                </p>

                <p>
                  {data?.saldoConsolidado == null
                      ? 'O saldo da carteira não está disponível para complementar a análise.'
                      : data.saldoConsolidado < 0
                          ? `O saldo negativo de ${money(data.saldoConsolidado)} reforça a importância de acompanhar a disponibilidade de recursos e a evolução financeira da carteira.`
                          : data.saldoConsolidado > 0
                              ? `A carteira apresenta saldo positivo de ${money(data.saldoConsolidado)}. Esse indicador complementa a análise da movimentação, permitindo distinguir os recursos acumulados do resultado financeiro do período.`
                              : 'O saldo da carteira encontra-se zerado no recorte analisado.'}

                  {' '}

                  {data?.comprometimentoEntradas != null &&
                      `Para cada R$ 100,00 recebidos, foram registrados ${money(data.comprometimentoEntradas)} em saídas efetivas.`}
                </p>
              </div>
            </div>

            {origin === 'CONSOLIDADA' && (
                <p className="live-caption">
                  A visão integrada da carteira considera clientes com consentimento Open Finance.
                </p>
            )}
          </DataState>
        </Panel>

        <div className="reference-dashboard-panels strategic-overview">
          <Panel
              title="Inteligência preventiva"
              subtitle="30 dias · Relacionamento PagBank"
              className="reference-panel"
          >
            <DataState query={preventive} empty="Sem priorização preventiva disponível.">
              <ReferenceMetrics
                  className="macro-metrics"
                  items={[
                    {
                      label: 'Clientes avaliados',
                      value: formatCount(totalPreventive),
                    },
                    {
                      label: 'Prioridade alta',
                      value: formatCount(preventiveDistribution?.Alta),
                      accent: 'danger',
                    },
                  ]}
              />

              <PriorityBars values={preventiveDistribution} />

              <div className="classification-coverage">
                <span>Cobertura da classificação</span>
                <strong>{percent(preventiveCoverage)}</strong>

                <p>
                  {formatCount(preventiveDistribution?.Indeterminada)}
                  {' clientes com prioridade indeterminada.'}
                </p>
              </div>

              <StrategicInsight
                  title="Leitura preventiva"
                  paragraphs={[
                    totalPreventive && preventiveDistribution
                        ? `${formatCount(preventiveDistribution.Alta)} clientes apresentam prioridade alta de acompanhamento preventivo, correspondendo a ${percent(preventiveDistribution.Alta / totalPreventive * 100)} da população avaliada. Essa representatividade permite dimensionar a concentração de clientes que demandam maior atenção quanto à sua condição financeira.`
                        : 'Não há informações suficientes para interpretar as prioridades preventivas.',

                    preventiveDistribution
                        ? `As prioridades média e baixa abrangem, respectivamente, ${formatCount(preventiveDistribution.Média)} e ${formatCount(preventiveDistribution.Baixa)} clientes. Essa diferenciação permite organizar o acompanhamento da carteira conforme os distintos níveis de atenção identificados.`
                        : 'A distribuição complementar das prioridades está indisponível.',

                    preventiveCoverage != null
                        ? `A cobertura de ${percent(preventiveCoverage)} indica a abrangência das classificações determinadas. Os clientes com prioridade indeterminada devem ser considerados separadamente, pois a insuficiência de evidências não permite concluir que estejam livres de risco financeiro.`
                        : 'A cobertura da classificação não está disponível.',
                  ]}
              />

              <div className="panel-navigation">
                <button
                    className="text-button"
                    onClick={() => onNavigate('riscos')}
                >
                  Explorar riscos <Icon name="arrow" size={15} />
                </button>
              </div>
            </DataState>
          </Panel>

          <Panel
              title="Inteligência comercial"
              subtitle="30 dias · Relacionamento PagBank"
              className="reference-panel"
          >
            <DataState query={commercial} empty="Sem priorização comercial disponível.">
              <ReferenceMetrics
                  className="macro-metrics"
                  items={[
                    {
                      label: 'Clientes avaliados',
                      value: formatCount(totalCommercial),
                    },
                    {
                      label: 'Prioridade alta',
                      value: formatCount(commercialDistribution?.Alta),
                      accent: 'lime',
                    },
                  ]}
              />

              <PriorityBars values={commercialDistribution} />

              <div className="classification-coverage">
                <span>Cobertura da classificação</span>
                <strong>{percent(commercialCoverage)}</strong>

                <p>
                  {formatCount(commercialDistribution?.Indeterminada)}
                  {' clientes com prioridade indeterminada.'}
                </p>
              </div>

              <StrategicInsight
                  title="Leitura comercial"
                  paragraphs={[
                    commercialDetermined && commercialDistribution
                        ? `Entre os ${formatCount(commercialDetermined)} clientes com prioridade determinada, ${formatCount(commercialDistribution.Alta)} apresentam prioridade comercial alta, representando ${percent(commercialDistribution.Alta / commercialDetermined * 100)} desse grupo. Essa concentração evidencia a relevância de aprofundar a análise das oportunidades identificadas nesses relacionamentos.`
                        : 'Não há prioridades comerciais determinadas neste recorte.',

                    commercialDistribution
                        ? `As prioridades média e baixa abrangem ${formatCount(commercialDistribution.Média)} e ${formatCount(commercialDistribution.Baixa)} clientes, respectivamente. A diferenciação das prioridades permite organizar a investigação do potencial comercial sem pressupor a adequação automática de produtos ou serviços.`
                        : 'A distribuição complementar das prioridades está indisponível.',

                    commercialCoverage != null
                        ? `A cobertura de ${percent(commercialCoverage)} limita a generalização dos resultados para toda a carteira. A predominância de classificações indeterminadas, quando presente, sinaliza a necessidade de ampliar as evidências disponíveis antes de estabelecer conclusões comerciais mais abrangentes.`
                        : 'A cobertura da classificação comercial não está disponível.',
                  ]}
              />

              <div className="panel-navigation">
                <button
                    className="text-button"
                    onClick={() => onNavigate('oportunidades')}
                >
                  Explorar oportunidades <Icon name="arrow" size={15} />
                </button>
              </div>
            </DataState>
          </Panel>

          <Panel
              title="Perfil comportamental da carteira"
              subtitle="90 dias · Relacionamento PagBank"
              className="reference-panel"
          >
            <DataState query={segmentation} empty="Sem segmentação disponível.">
              <ReferenceMetrics
                  className="macro-metrics"
                  items={[
                    {
                      label: 'Clientes segmentados',
                      value: formatCount(segmentation.data?.clientesSegmentados),
                      accent: 'lime',
                    },
                    {
                      label: 'Sem segmentação',
                      value: formatCount(segmentation.data?.clientesSemSegmentacao),
                    },
                  ]}
              />

              <DistributionChart
                  values={
                    segmentation.data
                        ? {
                          ...segmentation.data.distribuicaoSegmentos,
                          'Sem segmentação': segmentation.data.clientesSemSegmentacao,
                        }
                        : undefined
                  }
                  colors={segmentationColors}
              />

              <StrategicInsight
                  title="Leitura comportamental"
                  paragraphs={[
                    dominantSegment && segmentedClients
                        ? `O perfil predominante é ${dominantSegment[0].toLocaleLowerCase('pt-BR')}, reunindo ${formatCount(dominantSegment[1])} clientes e representando ${percent(dominantSegment[1] / segmentedClients * 100)} da população segmentada. Essa concentração caracteriza o comportamento financeiro predominante da carteira no período analisado.`
                        : 'Não há informações suficientes para identificar o perfil predominante.',

                    financialPressure && segmentedClients
                        ? `O segmento de pressão financeira elevada reúne ${formatCount(financialPressure[1])} clientes, correspondendo a ${percent(financialPressure[1] / segmentedClients * 100)} da população segmentada. Sua representatividade complementa a análise preventiva ao evidenciar um grupo com características financeiras que merecem investigação contextualizada.`
                        : 'A representatividade do segmento de pressão financeira elevada está indisponível.',

                    'A segmentação permite compreender diferenças entre os perfis da carteira e orientar análises de relacionamento mais contextualizadas. Os agrupamentos representam similaridades comportamentais e não constituem, isoladamente, classificações de risco ou recomendações comerciais.',
                  ]}
              />

              <div className="panel-navigation">
                <button
                    className="text-button"
                    onClick={() => onNavigate('segmentacao')}
                >
                  Explorar segmentos <Icon name="arrow" size={15} />
                </button>
              </div>
            </DataState>
          </Panel>

            <Panel
                title="Monitoramento de fraudes"
                subtitle="30 dias · Relacionamento PagBank"
                className="reference-panel"
            >
              <DataState query={alerts} empty="Sem resultados disponíveis.">
                <ReferenceMetrics
                    className="macro-metrics"
                    items={[
                      {
                        label: 'Alertas transacionais',
                        value: formatCount(alerts.data?.length),
                        accent: 'danger',
                      },
                      {
                        label: 'Clientes com alertas',
                        value: formatCount(alertedClients),
                      },
                    ]}
                />

                <div className="strategic-panel-distribution">
                  <div className="classification-coverage">
                    <span>Representatividade na carteira</span>

                    <strong>
                      {totalPreventive && alertedClients != null
                          ? percent(alertedClients / totalPreventive * 100)
                          : '—'}
                    </strong>

                    <p>
                      Clientes com alertas em relação à população
                      da análise preventiva.
                    </p>
                  </div>
                </div>

                <StrategicInsight
                    title="Leitura transacional"
                    paragraphs={[
                      alerts.data?.length
                          ? `Foram identificados ${formatCount(alerts.data.length)} alertas transacionais, envolvendo ${formatCount(alertedClients)} clientes no período analisado. A quantidade de ocorrências e de clientes distintos permite diferenciar o volume de alertas da abrangência de sua distribuição na carteira.`
                          : 'Não foram recuperados alertas transacionais para este período.',

                      totalPreventive && alertedClients != null
                          ? `Os clientes com alertas representam ${percent(alertedClients / totalPreventive * 100)} da população da análise preventiva. Essa representatividade auxilia no dimensionamento do acompanhamento transacional, sem indicar a proporção de transações efetivamente avaliadas.`
                          : 'A representatividade dos clientes com alertas está indisponível.',

                      'Os alertas representam suspeitas que requerem investigação contextualizada das transações. Não constituem confirmação de fraude, e a ausência de alertas não comprova a inexistência de irregularidades.',
                    ]}
                />

                <div className="panel-navigation">
                  <button
                      className="text-button"
                      onClick={() => onNavigate('riscos')}
                  >
                    Explorar alertas <Icon name="arrow" size={15} />
                  </button>
                </div>
              </DataState>
            </Panel>

            <Panel
                title="Perspectivas financeiras"
                subtitle="Horizonte de 30 dias · PagBank"
                className="reference-panel"
            >
              <DataState
                  query={portfolioAnalysis}
                  empty="Nenhuma análise preditiva disponível."
              >
                <ReferenceMetrics
                    className="macro-metrics"
                    items={[
                      {
                        label: 'Previsões disponíveis',
                        value: formatCount(forecastTotal),
                      },
                      {
                        label: 'Resultado previsto médio',
                        value: money(forecastAverage),
                        accent: forecastAverage != null
                            ? forecastAverage < 0 ? 'danger' : 'lime'
                            : undefined,
                      },
                    ]}
                />

                <div className="strategic-panel-distribution">
                  <CompositionBar
                      items={[
                        {
                          label: 'Resultado negativo',
                          value: forecastNegative,
                          color: chartColors.danger,
                        },
                        {
                          label: 'Resultado positivo',
                          value: forecastPositive,
                          color: chartColors.mint,
                        },
                        {
                          label: 'Resultado neutro',
                          value: forecastNeutral,
                          color: chartColors.neutral,
                        },
                      ]}
                  />
                </div>

                <StrategicInsight
                    title="Leitura prospectiva"
                    paragraphs={[
                      forecastTotal
                          ? `${formatCount(forecastNegative)} das ${formatCount(forecastTotal)} previsões disponíveis apresentam resultado financeiro negativo, correspondendo a ${percent(forecastNegative / forecastTotal * 100)} da população com previsão. Essa distribuição permite dimensionar a perspectiva de desequilíbrio entre entradas e saídas no horizonte analisado.`
                          : 'Não há previsões suficientes para interpretar as perspectivas financeiras.',

                      forecastAverage != null
                          ? `O resultado previsto médio de ${money(forecastAverage)} complementa a leitura da distribuição ao indicar a magnitude média do resultado estimado por cliente. A média deve ser interpretada em conjunto com a dispersão das previsões, pois não representa necessariamente a condição individual de cada relacionamento.`
                          : 'O resultado previsto médio está indisponível.',

                      'A análise prospectiva complementa os indicadores financeiros observados e auxilia na antecipação de possíveis necessidades de acompanhamento. As estimativas representam tendências condicionadas aos dados disponíveis, não garantias de resultados futuros.',
                    ]}
                />

                <div className="panel-navigation">
                  <button
                      className="text-button"
                      onClick={() => onNavigate('previsoes')}
                  >
                    Explorar perspectivas <Icon name="arrow" size={15} />
                  </button>
                </div>

              </DataState>
            </Panel>

            <Panel
                title="Exposição financeira"
                subtitle="30 dias · Relacionamento PagBank"
                className="reference-panel"
            >
              <DataState
                  query={portfolioAnalysis}
                  empty="Nenhuma análise de exposição disponível."
              >
                <ReferenceMetrics
                    className="macro-metrics"
                    items={[
                      {
                        label: 'Clientes em atenção',
                        value: formatCount(exposureAttention),
                        accent: 'danger',
                      },
                      {
                        label: 'Cobertura dos indicadores',
                        value: percent(exposureCoverage),
                      },
                    ]}
                />

                <div className="strategic-panel-distribution">
                  <CompositionBar
                      items={[
                        {
                          label: 'Exposição elevada',
                          value: exposureAttention,
                          color: chartColors.danger,
                        },
                        {
                          label: 'Demais clientes avaliáveis',
                          value: exposureComplete.length - exposureAttention,
                          color: chartColors.mint,
                        },
                      ]}
                  />
                </div>

                <StrategicInsight
                    title="Leitura da exposição"
                    paragraphs={[
                      exposureComplete.length
                          ? `${formatCount(exposureAttention)} dos ${formatCount(exposureComplete.length)} clientes com ambos os indicadores disponíveis apresentam comprometimento igual ou superior a 100% e resultado financeiro negativo, representando ${percent(exposureAttention / exposureComplete.length * 100)} da população avaliável.`
                          : 'Não há indicadores suficientes para avaliar a exposição financeira.',

                      'A combinação desses indicadores evidencia situações em que as saídas superam os recursos recebidos no período. Sua análise conjunta permite identificar pressões sobre o equilíbrio financeiro que poderiam ser insuficientemente caracterizadas pela observação isolada de um único indicador.',

                      exposureCoverage != null
                          ? `A cobertura de ${percent(exposureCoverage)} delimita a abrangência da avaliação. Os clientes sem informações suficientes não integram a distribuição e não devem ser interpretados como clientes sem exposição financeira.`
                          : 'A cobertura dos indicadores está indisponível.',
                    ]}
                />

                <div className="panel-navigation">
                  <button
                      className="text-button"
                      onClick={() => onNavigate('riscos')}
                  >
                    Explorar exposição <Icon name="arrow" size={15} />
                  </button>
                </div>
              </DataState>
            </Panel>
        </div>

        <Panel
            title="Síntese estratégica da carteira"
            subtitle="Interpretação integrada das dimensões financeiras e estratégicas"
            className="reference-panel"
        >
          <div className="strategic-synthesis">

            <StrategicInsight
                title="Equilíbrio e sustentabilidade financeira"
                paragraphs={[
                  data?.resultadoFinanceiro != null
                      ? `A carteira apresenta resultado financeiro de ${money(data.resultadoFinanceiro)} no recorte selecionado. ${
                          data.resultadoFinanceiro < 0
                              ? 'O resultado negativo evidencia um desequilíbrio entre os recursos recebidos e as saídas efetivas, indicando pressão sobre a capacidade de geração de excedentes financeiros.'
                              : data.resultadoFinanceiro > 0
                                  ? 'O resultado positivo indica geração de excedentes financeiros no período, embora não assegure equilíbrio individual ou sustentabilidade nos períodos seguintes.'
                                  : 'O equilíbrio entre entradas e saídas não representa, isoladamente, estabilidade financeira.'
                      }`
                      : 'O resultado financeiro da carteira está indisponível.',

                  data?.saldoConsolidado != null
                      ? `O saldo da carteira, de ${money(data.saldoConsolidado)}, complementa a análise ao representar a posição financeira acumulada. Sua interpretação conjunta com o resultado do período permite diferenciar a disponibilidade de recursos da dinâmica recente de movimentação.`
                      : 'A posição financeira acumulada está indisponível.',

                  'A avaliação do equilíbrio financeiro deve considerar a composição das despesas, a evolução histórica dos indicadores e a distribuição dos recursos entre instituições, quando disponível.',
                ]}
            />

            <StrategicInsight
                title="Exposição e acompanhamento preventivo"
                paragraphs={[
                  preventiveDistribution && totalPreventive
                      ? `A classificação preventiva identifica ${formatCount(preventiveDistribution.Alta)} clientes com prioridade alta, equivalentes a ${percent(preventiveDistribution.Alta / totalPreventive * 100)} da população avaliada. Essa distribuição dimensiona a necessidade de aprofundamento das análises individuais e de organização do acompanhamento preventivo.`
                      : 'A classificação preventiva está indisponível.',

                  exposureComplete.length
                      ? `Complementarmente, ${formatCount(exposureAttention)} clientes apresentam simultaneamente comprometimento igual ou superior a 100% e resultado financeiro negativo. Essa condição representa ${percent(exposureAttention / exposureComplete.length * 100)} dos clientes com indicadores suficientes para a análise de exposição.`
                      : 'A avaliação complementar da exposição está indisponível.',

                  alertedClients != null
                      ? `O monitoramento transacional identifica ${formatCount(alertedClients)} clientes com alertas. As suspeitas transacionais constituem uma dimensão complementar de atenção e devem ser investigadas separadamente das classificações de risco financeiro.`
                      : 'O monitoramento transacional está indisponível.',

                  'Essas populações podem apresentar sobreposição. Seus quantitativos não devem ser somados como se representassem grupos distintos de clientes.',
                ]}
            />

            <StrategicInsight
                title="Comportamento e potencial de relacionamento"
                paragraphs={[
                  dominantSegment && segmentedClients
                      ? `A segmentação comportamental identifica ${dominantSegment[0].toLocaleLowerCase('pt-BR')} como perfil predominante, representando ${percent(dominantSegment[1] / segmentedClients * 100)} dos clientes segmentados. Essa composição oferece uma referência para compreender as características financeiras predominantes e as diferenças entre os grupos da carteira.`
                      : 'A composição comportamental está indisponível.',

                  commercialDetermined && commercialDistribution
                      ? `A análise comercial identifica ${formatCount(commercialDistribution.Alta)} clientes com prioridade alta entre ${formatCount(commercialDetermined)} classificações determinadas. A cobertura de ${percent(commercialCoverage)} deve ser considerada ao interpretar o alcance das oportunidades identificadas.`
                      : 'As prioridades comerciais determinadas estão indisponíveis.',

                  'A interpretação conjunta dos perfis comportamentais e das oportunidades comerciais favorece análises de relacionamento compatíveis com as características financeiras dos clientes. Entretanto, a identificação de oportunidades não implica elegibilidade automática, contratação ou adequação de produtos financeiros.',
                ]}
            />

            <StrategicInsight
                title="Perspectivas e acompanhamento futuro"
                paragraphs={[
                  forecastTotal
                      ? `A análise prospectiva apresenta ${formatCount(forecastTotal)} previsões disponíveis, das quais ${formatCount(forecastNegative)} indicam resultado negativo e ${formatCount(forecastPositive)} indicam resultado positivo. A proporção de resultados negativos, de ${percent(forecastNegative / forecastTotal * 100)}, dimensiona a perspectiva de desequilíbrio financeiro no horizonte analisado.`
                      : 'As perspectivas financeiras estão indisponíveis.',

                  forecastAverage != null
                      ? `O resultado previsto médio de ${money(forecastAverage)} complementa essa distribuição ao indicar a magnitude média dos resultados estimados. A comparação com os indicadores observados pode auxiliar na identificação de possíveis mudanças ou persistências das condições financeiras, desde que considerados os respectivos recortes.`
                      : 'A magnitude média dos resultados previstos está indisponível.',

                  'A integração das perspectivas financeiras com os indicadores de desempenho, exposição e comportamento permite estruturar um acompanhamento mais abrangente da carteira. As previsões devem ser reavaliadas à medida que novas informações se tornam disponíveis, preservando a distinção entre resultados observados e estimados.',
                ]}
            />

          </div>

          <p className="live-caption">
            A interpretação integrada considera dimensões com períodos,
            abrangências, critérios e populações próprios. Os resultados
            constituem subsídios analíticos de apoio à tomada de decisão,
            não substituem a avaliação profissional e não representam
            decisões automatizadas.
          </p>
        </Panel>

      </div>
  );
}

function Analises({filters, access, onClient, onNavigate, onChat,}: { filters: FiltersProps; access: Permissions; onClient: (cliente: Cliente) => void; onNavigate: (tela: Tela) => void; onChat: () => void; }) {
  const { date, period, origin, inicio, fim } = filters;
  const [selected, setSelected] = useState(0);

  const clients = useQuery(api.clientes);
  const client = clients.data?.find((item) => item.id === selected);
  const effectiveOrigin = client && !client.openFinance ? 'PAGBANK' : origin;
  const wallet = useQuery(date && access.dashboard ? api.carteira : null, date, period, origin,);

  const individual = useQuery(
      date && client && !access.dashboard ? api.indicadoresCliente : null,
      selected, date, period, effectiveOrigin,
  );

  const indicators = access.dashboard ? wallet : individual;
  const transactions = useQuery(client ? api.transacoes : null, selected, inicio, fim,);
  const data = indicators.data;

  const expenseEntries = Object.entries(data?.distribuicaoDespesas ?? {})
      .filter(([, value]) => Number.isFinite(value) && value > 0)
      .sort((a, b) => b[1] - a[1]);

  const mainExpense = expenseEntries[0];
  const secondExpense = expenseEntries[1];

  const expenseConcentration = expenseEntries.length >= 2
      ? expenseEntries[0][1] + expenseEntries[1][1]
      : undefined;

  const resourceEntries = Object.entries(
      data?.distribuicaoRecursosInstituicao ?? {}
  )
      .filter(([, value]) => Number.isFinite(value))
      .sort((a, b) => b[1] - a[1]);

  const pagBankShare = resourceEntries.find(
      ([name]) => name.toUpperCase() === 'PAGBANK'
  )?.[1];

  const mainInstitution = resourceEntries[0];

  const signedResources = resourceEntries.some(
      ([, value]) => value < 0 || value > 100
  );

  const financialOrigin = data?.origemDados ??
      (access.dashboard ? origin : effectiveOrigin);

  return (
      <div className="reference-page reference-analysis">
        <div className="page-heading-row">
          <ReferenceHeading icon="trend">
            Desempenho financeiro
          </ReferenceHeading>

          <button
              className="assistant-access-button"
              onClick={onChat}
          >
            <Icon name="chat" size={17} />
            Consultar assistente
          </button>
        </div>

        <p className="live-caption">
          {access.dashboard
              ? 'Análise da movimentação financeira, evolução dos recursos e composição das despesas da carteira, ' +
              'permitindo compreender a capacidade financeira dos clientes e identificar alterações em seu comportamento.'
              : 'Consulta dos indicadores financeiros individuais dos clientes.'}
        </p>

        <Filters
            {...filters}
            origin={access.dashboard ? origin : effectiveOrigin}
            allowConsolidated={access.dashboard || client?.openFinance === true}
        />

        <DataState
            query={indicators}
            empty={
              !access.dashboard && !client
                  ? 'Selecione um cliente para consultar os indicadores.'
                  : 'Sem indicadores para a data, período e origem selecionados.'
            }
        >
            <Panel
                title={access.dashboard
                    ? 'Situação financeira da carteira'
                    : 'Situação financeira do cliente'}
                subtitle={period + ' dias · ' + originLabel(data?.origemDados ?? origin)}
                className="reference-panel financial-situation-panel"
            >
                <ReferenceMetrics
                    className="macro-metrics financial-metrics financial-metrics-wide"
                items={[
                  {
                    label: 'Entradas efetivas',
                    value: money(data?.entradas),
                    note: data?.variacaoEntradas != null
                        ? `Variação: ${percent(data.variacaoEntradas)}`
                        : undefined,
                  },
                  {
                    label: 'Saídas efetivas',
                    value: money(data?.saidas),
                    note: data?.variacaoSaidas != null
                        ? `Variação: ${percent(data.variacaoSaidas)}`
                        : undefined,
                  },
                  {
                    label: 'Resultado financeiro',
                    value: money(data?.resultadoFinanceiro),
                    note: 'Entradas menos saídas',
                    accent: data?.resultadoFinanceiro == null
                        ? undefined
                        : data.resultadoFinanceiro < 0
                            ? 'danger'
                            : 'lime',
                  },
                  {
                    label: access.dashboard
                        ? 'Saldo da carteira'
                        : 'Saldo financeiro',
                    value: money(data?.saldoConsolidado),
                    accent: data?.saldoConsolidado == null
                        ? undefined
                        : data.saldoConsolidado < 0
                            ? 'danger'
                            : 'lime',
                  },
                  {
                    label: 'Ticket médio',
                    value: money(data?.ticketMedio),
                  },
                  {
                    label: 'Comprometimento das entradas',
                    value: percent(data?.comprometimentoEntradas),
                    accent: data?.comprometimentoEntradas == null
                        ? undefined
                        : data.comprometimentoEntradas > 100
                            ? 'danger'
                            : undefined,
                  },
                ]}
            />

              <div className="financial-history-grid">
                <div className="financial-history-section">
                  <h3 className="history-chart-heading">
                    Movimentação financeira
                  </h3>
                    <p className="live-caption">
                      Comparação entre os recursos recebidos e os valores
                      destinados às saídas efetivas no período.
                    </p>

                  <FinancialMovementBars
                      entradas={data?.entradas}
                      saidas={data?.saidas}
                  />

                  <div className="client-financial-result">
                    <span>Resultado financeiro</span>

                    <strong className={
                      data?.resultadoFinanceiro == null
                          ? ''
                          : data.resultadoFinanceiro < 0
                              ? 'financial-negative'
                              : 'financial-positive'
                    }>
                      {money(data?.resultadoFinanceiro)}
                    </strong>
                  </div>

                  <ReferenceMetrics
                      className="macro-metrics financial-complementary-metrics"
                      items={[
                        {
                          label: 'Margem financeira',
                          value: percent(data?.capacidadePoupanca, 2),
                          accent: data?.capacidadePoupanca == null
                              ? undefined
                              : data.capacidadePoupanca < 0
                                  ? 'danger'
                                  : 'lime',
                        },
                        {
                          label: 'Saídas a cada R$ 100 recebidos',
                          value: money(data?.comprometimentoEntradas),
                        },
                      ]}
                  />
                </div>

                <div className="financial-history-section">
                  <h3 className="history-chart-heading">
                    Composição do resultado
                  </h3>
                  <p className="live-caption">
                    Demonstração de como as entradas e saídas
                    compõem o resultado financeiro do período.
                  </p>

                  <MovementComparison
                      entradas={data?.entradas}
                      saidas={data?.saidas}
                      showSummary={false}
                  />
                  <p className="live-caption">
                    {data?.resultadoFinanceiro == null
                        ? 'Resultado financeiro indisponível.'
                        : data.resultadoFinanceiro < 0
                            ? 'O resultado negativo corresponde à parcela das saídas não coberta pelas entradas efetivas.'
                            : data.resultadoFinanceiro > 0
                                ? 'O resultado positivo corresponde aos recursos recebidos que excederam as saídas efetivas.'
                                : 'As entradas e saídas apresentam equilíbrio no período analisado.'}
                  </p>

                </div>
              </div>

              <div className="financial-complementary financial-history-section">
                <h3 className="history-chart-heading">
                  Indicadores financeiros complementares
                </h3>

              <ReferenceMetrics
                  className="macro-metrics financial-metrics"
                  items={[
                    {
                      label: 'Saldo médio',
                      value: money(data?.saldoMedio),
                      accent: data?.saldoMedio == null
                          ? undefined
                          : data.saldoMedio < 0
                              ? 'danger'
                              : undefined,
                    },
                    {
                      label: 'Capacidade de poupança',
                      value: percent(data?.capacidadePoupanca, 2),
                      accent: data?.capacidadePoupanca == null
                          ? undefined
                          : data.capacidadePoupanca < 0
                              ? 'danger'
                              : 'lime',
                    },
                    {
                      label: 'Frequência transacional',
                      value: formatCount(data?.frequenciaTransacional),
                    },
                  ]}
              />
            </div>

            <StrategicInsight
                title="Síntese financeira"
                paragraphs={[
                  data?.entradas != null &&
                  data?.saidas != null &&
                  data?.resultadoFinanceiro != null
                      ? `No período analisado, foram registradas entradas efetivas de ${money(data.entradas)} e saídas de ${money(data.saidas)}, resultando em ${money(data.resultadoFinanceiro)}. ${
                          data.resultadoFinanceiro < 0
                              ? 'As saídas superaram os recursos recebidos, caracterizando um déficit financeiro e indicando pressão sobre a capacidade de geração de excedentes.'
                              : data.resultadoFinanceiro > 0
                                  ? 'Os recursos recebidos superaram as saídas efetivas, caracterizando um excedente financeiro no período.'
                                  : 'Os recursos recebidos foram integralmente absorvidos pelas saídas efetivas, sem geração de excedente financeiro.'
                      }`
                      : 'Não há indicadores suficientes para interpretar o resultado financeiro do período.',

                  data?.comprometimentoEntradas != null &&
                  data?.capacidadePoupanca != null
                      ? `Para cada R$ 100,00 recebidos, foram registrados ${money(data.comprometimentoEntradas)} em saídas efetivas. A capacidade de poupança de ${percent(data.capacidadePoupanca)} complementa essa análise ao representar a proporção do resultado financeiro em relação aos recursos recebidos. Esses indicadores permitem avaliar o equilíbrio entre recebimentos e despesas, sem depender exclusivamente dos valores monetários absolutos.`
                      : 'A análise proporcional do comprometimento e da capacidade de poupança está indisponível para este recorte.',

                  data?.saldoConsolidado != null &&
                  data?.saldoMedio != null
                      ? `O saldo financeiro de ${money(data.saldoConsolidado)} e o saldo médio de ${money(data.saldoMedio)} complementam a avaliação da disponibilidade de recursos. Enquanto o saldo representa a posição financeira acumulada, o saldo médio permite contextualizar a disponibilidade ao longo do período. A interpretação conjunta desses indicadores com o resultado financeiro auxilia na distinção entre condições acumuladas e movimentações recentes.`
                      : 'A avaliação conjunta do saldo acumulado e do saldo médio está indisponível.',

                  data?.frequenciaTransacional != null &&
                  data?.ticketMedio != null
                      ? `A frequência de ${formatCount(data.frequenciaTransacional)} movimentações e o ticket médio de ${money(data.ticketMedio)} caracterizam a intensidade e a magnitude média da atividade transacional. Esses indicadores complementam a compreensão do comportamento financeiro, mas não representam, isoladamente, capacidade de pagamento, rentabilidade ou estabilidade financeira.`
                      : 'Os indicadores complementares da atividade transacional estão indisponíveis.',
                ]}
            />
          </Panel>
        </DataState>

        <Panel
            title="Evolução financeira"
            subtitle={
                'Até seis referências mensais · Janelas de 30 dias · ' +
                originLabel(access.dashboard ? origin : effectiveOrigin)
            }
            className="reference-panel financial-situation-panel"
        >
          <p className="live-caption">
            Comparação histórica dos indicadores financeiros para
            identificar alterações na movimentação, no equilíbrio
            entre entradas e saídas e na posição dos recursos ao
            longo do tempo.
          </p>

          <FinancialHistoryChart
              date={date}
              origin={access.dashboard ? origin : effectiveOrigin}
              wallet={access.dashboard}
              clientId={access.dashboard ? undefined : client?.id}
          />
        </Panel>

        <Panel
            title="Distribuição dos recursos financeiros"
            subtitle={period + ' dias · ' + originLabel(financialOrigin)}
            className="reference-panel financial-situation-panel"
        >
          <ReferenceMetrics
              className="macro-metrics financial-metrics"
              items={[
                {
                  label: 'Participação do PagBank',
                  value: percent(pagBankShare),
                  accent: 'lime',
                },
                {
                  label: 'Instituições representadas',
                  value: resourceEntries.length
                      ? formatCount(resourceEntries.length)
                      : '—',
                },
              ]}
          />

          <div className="financial-complementary">
            <h3 className="history-chart-heading">
              Participação por instituição
            </h3>

            <ResourceDistributionChart
                values={data?.distribuicaoRecursosInstituicao}
            />
          </div>

          <StrategicInsight
              title="Leitura da distribuição dos recursos"
              paragraphs={[
                resourceEntries.length
                    ? financialOrigin === 'PAGBANK'
                        ? 'A distribuição apresentada considera exclusivamente os recursos abrangidos pelo relacionamento PagBank. A participação integral da instituição neste recorte não permite concluir que os clientes não possuam recursos em outras instituições financeiras.'
                        : `A distribuição consolidada contempla ${formatCount(resourceEntries.length)} instituições representadas nos indicadores disponíveis, permitindo contextualizar a posição financeira entre os relacionamentos bancários considerados.`
                    : 'A distribuição dos recursos entre instituições está indisponível.',

                pagBankShare != null
                    ? `A participação calculada para o PagBank corresponde a ${percent(pagBankShare)} no recorte selecionado. Esse indicador complementa a compreensão da posição financeira da carteira e da distribuição dos recursos entre os relacionamentos disponíveis.`
                    : 'A participação do PagBank está indisponível.',

                signedResources
                    ? 'A presença de participações negativas ou superiores a 100% decorre da distribuição baseada em saldos com sinais distintos. Esses valores devem ser interpretados como contribuições relativas ao saldo líquido, e não como parcelas convencionais de uma distribuição exclusivamente positiva.'
                    : 'A distribuição deve ser interpretada em conjunto com os valores dos saldos e a abrangência dos dados financeiros disponíveis.',
              ]}
          />
        </Panel>

         <DataState
            query={indicators}
            empty="Sem distribuições financeiras disponíveis."
        >
          <Panel
              title="Composição das despesas"
              subtitle={period + ' dias · ' + originLabel(financialOrigin)}
              className="reference-panel financial-situation-panel"
          >
            <div className="financial-history-grid">
              <div className="financial-history-section">
                <h3 className="history-chart-heading">
                  Distribuição das despesas por categoria
                </h3>

                <p className="live-caption">
                  Participação percentual de cada categoria
                  nas saídas consideradas pelo indicador.
                </p>

                <PercentageBars
                    values={data?.distribuicaoDespesas}
                />
              </div>

              <div className="financial-history-section">
                <h3 className="history-chart-heading">
                  Concentração acumulada das despesas
                </h3>

                <p className="live-caption">
                  Distribuição decrescente das categorias
                  e evolução da participação acumulada.
                </p>

                  <ExpenseParetoChart
                      values={data?.distribuicaoDespesas}
                      showSummary={false}
                  />

                <ReferenceMetrics
                    className="macro-metrics financial-concentration-metric"
                    items={[
                      {
                        label: 'Concentração nas maiores categorias',
                        value: percent(expenseConcentration, 2),
                        note: mainExpense && secondExpense
                            ? `${mainExpense[0]} e ${secondExpense[0]}`
                            : undefined,
                      },
                    ]}
                />

              </div>
            </div>

            <StrategicInsight
                title="Leitura da composição das despesas"
                paragraphs={[
                  mainExpense
                      ? `A categoria ${mainExpense[0]} apresenta a maior participação na composição das despesas, correspondendo a ${percent(mainExpense[1])} do total considerado pelo indicador. Sua representatividade permite identificar a principal dimensão de utilização dos recursos financeiros no período analisado.`
                      : 'Não há informações suficientes para identificar a principal categoria de despesas.',

                  mainExpense && secondExpense && expenseConcentration != null
                      ? `As categorias ${mainExpense[0]} e ${secondExpense[0]} concentram conjuntamente ${percent(expenseConcentration)} das despesas. Essa composição evidencia o grau de concentração dos recursos utilizados e permite direcionar análises complementares para as categorias com maior participação financeira.`
                      : 'A concentração conjunta das principais categorias está indisponível.',

                  expenseEntries.length
                      ? `Foram identificadas ${formatCount(expenseEntries.length)} categorias com participação positiva na distribuição das despesas. A leitura acumulada permite distinguir a contribuição das categorias predominantes da participação das demais categorias, complementando a avaliação do comprometimento das entradas e da capacidade de geração de excedentes.`
                      : 'A distribuição das categorias está indisponível.',

                  'A concentração das despesas não caracteriza, isoladamente, inadequação financeira. A interpretação deve considerar a natureza das movimentações, sua recorrência, a evolução dos recebimentos e as características dos relacionamentos analisados.',
                ]}
            />
          </Panel>

           <Panel
               title="Síntese do desempenho financeiro"
               subtitle="Interpretação integrada dos indicadores do recorte selecionado"
               className="reference-panel"
           >
            <div className="strategic-synthesis">

              <StrategicInsight
                  title="Equilíbrio entre recebimentos e despesas"
                  paragraphs={[
                    data?.resultadoFinanceiro != null
                        ? `O resultado financeiro de ${money(data.resultadoFinanceiro)} caracteriza ${
                            data.resultadoFinanceiro < 0
                                ? 'um déficit entre os recursos recebidos e utilizados'
                                : data.resultadoFinanceiro > 0
                                    ? 'um excedente entre os recursos recebidos e utilizados'
                                    : 'um equilíbrio entre os recursos recebidos e utilizados'
                        } no período analisado. Essa condição representa a dinâmica financeira do recorte, não necessariamente a posição financeira acumulada.`
                        : 'O resultado financeiro está indisponível.',

                    data?.comprometimentoEntradas != null &&
                    data?.capacidadePoupanca != null
                        ? `O comprometimento de ${percent(data.comprometimentoEntradas)} e a capacidade de poupança de ${percent(data.capacidadePoupanca)} complementam a avaliação ao dimensionar a utilização proporcional dos recursos recebidos. ${
                            data.comprometimentoEntradas > 100
                                ? 'A utilização superior aos recebimentos evidencia pressão sobre a capacidade de geração de excedentes financeiros.'
                                : 'A relação entre recebimentos e utilização dos recursos deve ser acompanhada ao longo dos períodos para avaliar sua sustentabilidade.'
                        }`
                        : 'Os indicadores proporcionais estão indisponíveis.',

                    'A interpretação do equilíbrio financeiro deve considerar a persistência dos resultados ao longo das referências históricas, evitando generalizar a condição observada em um único período.',
                  ]}
              />

              <StrategicInsight
                  title="Disponibilidade e atividade financeira"
                  paragraphs={[
                    data?.saldoConsolidado != null &&
                    data?.saldoMedio != null
                        ? `O saldo financeiro de ${money(data.saldoConsolidado)} e o saldo médio de ${money(data.saldoMedio)} permitem contextualizar a posição acumulada e a disponibilidade média dos recursos. ${
                            data.saldoConsolidado < 0
                                ? 'A posição acumulada negativa merece investigação conjunta com a evolução dos resultados financeiros e das obrigações existentes.'
                                : 'A posição acumulada não deve ser interpretada isoladamente como garantia de estabilidade financeira.'
                        }`
                        : 'Os indicadores de disponibilidade financeira estão incompletos.',

                    data?.ticketMedio != null &&
                    data?.frequenciaTransacional != null
                        ? `A atividade financeira compreende ${formatCount(data.frequenciaTransacional)} movimentações, com ticket médio de ${money(data.ticketMedio)}. A análise desses indicadores permite contextualizar a intensidade transacional em relação ao volume financeiro movimentado.`
                        : 'Os indicadores da atividade transacional estão indisponíveis.',

                    'A intensidade das movimentações e a disponibilidade financeira representam dimensões distintas. Uma atividade transacional elevada não implica necessariamente geração de excedentes ou maior capacidade financeira.',
                  ]}
              />

              <StrategicInsight
                  title="Estrutura e concentração das despesas"
                  paragraphs={[
                    mainExpense && secondExpense && expenseConcentration != null
                        ? `A composição das despesas apresenta concentração nas categorias ${mainExpense[0]} e ${secondExpense[0]}, responsáveis conjuntamente por ${percent(expenseConcentration)} da distribuição. A identificação das categorias predominantes permite contextualizar os fatores associados à utilização dos recursos no período.`
                        : 'A concentração das despesas está indisponível.',

                    data?.comprometimentoEntradas != null
                        ? `A composição das despesas deve ser interpretada em conjunto com o comprometimento das entradas de ${percent(data.comprometimentoEntradas)}. Essa leitura integrada permite distinguir a estrutura de utilização dos recursos da pressão financeira observada no período.`
                        : 'O comprometimento das entradas está indisponível.',

                    'A análise das categorias predominantes pode subsidiar investigações sobre recorrência, concentração de obrigações e alterações no padrão de despesas. Entretanto, os percentuais agregados não permitem estabelecer relações causais ou concluir sobre a adequação das despesas individuais.',
                  ]}
              />

              <StrategicInsight
                  title="Distribuição institucional e abrangência"
                  paragraphs={[
                    financialOrigin === 'PAGBANK'
                        ? 'Os indicadores financeiros deste recorte representam exclusivamente o relacionamento PagBank. Essa abrangência permite compreender a movimentação interna, mas não caracteriza necessariamente a condição financeira integral dos clientes.'
                        : 'Os indicadores consolidados ampliam a perspectiva financeira ao considerar os relacionamentos institucionais abrangidos pelos dados disponíveis e pelo consentimento Open Finance.',

                    mainInstitution && !signedResources
                        ? `A maior participação institucional corresponde a ${mainInstitution[0].toUpperCase() === 'PAGBANK'
                            ? 'PagBank'
                            : mainInstitution[0].replace(/^BANCO(\\d+)$/i, 'Banco $1')}, com ${percent(mainInstitution[1])}. Essa distribuição complementa a análise da posição financeira e dos relacionamentos bancários representados.`
                        : signedResources
                            ? 'A distribuição institucional contém contribuições com sinais distintos, exigindo interpretação conjunta com o saldo líquido consolidado.'
                            : 'A concentração institucional está indisponível.',

                    'A integração das informações de movimentação, saldo, despesas e distribuição institucional oferece uma perspectiva mais abrangente do desempenho financeiro. As conclusões devem respeitar o período selecionado, a disponibilidade dos indicadores e os limites da abrangência financeira.',
                  ]}
              />

            </div>

            <p className="live-caption">
              Os indicadores apresentados constituem subsídios analíticos
              de apoio à avaliação profissional. Sua interpretação deve
              considerar a abrangência, a disponibilidade e as características
              dos dados financeiros analisados.
            </p>
          </Panel>

        </DataState>

        {!access.dashboard && (
        <Panel
            title="Consulta individual"
            className="reference-panel"
            subtitle={period + ' dias · ' + originLabel(effectiveOrigin)}
            action={
                client && (
                    <button className="text-button" onClick={() => onClient(client)}>
                      Abrir ficha
                    </button>
                )
            }
        >
            <details className="matrix-details">
                <summary>
                    Consultar movimentações individuais
                </summary>

              <ClientPicker
                  clients={clients}
                  cliente={client ?? null}
                  onSelect={(item) => setSelected(item?.id ?? 0)}
              />

              <DataState
                  query={transactions}
                  empty={client ? 'Selecione uma data com movimentações.' : 'Selecione um cliente.'}
              >
                <TransactionsTable
                    transactions={transactions.data ?? []}
                    origin={effectiveOrigin}
                />
              </DataState>
            </details>
        </Panel>
        )}

        <div className="integration-toolbar">
          {access.risk && (
              <button className="text-button" onClick={() => onNavigate('riscos')}>
                Riscos e fraudes <Icon name="arrow" size={15} />
              </button>
          )}

          <button className="text-button" onClick={() => onNavigate('previsoes')}>
            Previsões financeiras <Icon name="arrow" size={15} />
          </button>

          {access.business && (
              <button className="text-button" onClick={() => onNavigate('oportunidades')}>
                Oportunidades <Icon name="arrow" size={15} />
              </button>
          )}
        </div>

      </div>
  );
}

function TransactionsTable({transactions, origin, interactive = false,}: { transactions: Transacao[]; origin: OrigemDados; interactive?: boolean; }) {

  const [search, setSearch] = useState('');
  const [direction, setDirection] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(0);

  const rows = transactions
      .filter(item =>
          origin === 'CONSOLIDADA' ||
          item.instituicaoOrigem === 'PAGBANK'
      )
      .sort((a, b) => b.dataHora.localeCompare(a.dataHora));

  const categories = [...new Set(
      rows.map(item => item.categoria).filter(Boolean)
  )].sort();

  const filtered = interactive
      ? rows.filter(item =>
          (!direction || item.direcao === direction) &&
          (!category || item.categoria === category) &&
          [
            dateLabel(item.dataHora),
            item.tipoTransacao,
            item.categoria,
            item.modalidade,
            institutions[item.instituicaoOrigem] ?? item.instituicaoOrigem,
            money(item.valor),
          ].join(' ').toLowerCase().includes(search.toLowerCase())
      )
      : rows;

  const pageSize = interactive ? 10 : 12;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages - 1);

  const visible = filtered.slice(
      currentPage * pageSize,
      (currentPage + 1) * pageSize,
  );

  if (!rows.length) {
    return <p className="breakdown-empty">
      Nenhuma transação para este recorte.
    </p>;
  }

  return <>
    {interactive && (
        <div className="client-transaction-filters">

          <input
              aria-label="Buscar movimentação"
              placeholder="Buscar movimentação"
              value={search}
              onChange={event => {
                setSearch(event.target.value);
                setPage(0);
              }}
          />

          <select
              aria-label="Tipo de movimentação"
              value={direction}
              onChange={event => {
                setDirection(event.target.value);
                setPage(0);
              }}
          >
            <option value="">Todos os tipos</option>
            <option value="ENTRADA">Entrada</option>
            <option value="SAIDA">Saída</option>
          </select>

          <select
              aria-label="Categoria"
              value={category}
              onChange={event => {
                setCategory(event.target.value);
                setPage(0);
              }}
          >
            <option value="">Todas as categorias</option>

            {categories.map(item => (
                <option key={item} value={item}>{item}</option>
            ))}
          </select>

        </div>
    )}

    <div className="table-scroll">
      <table>

        <thead>
        <tr>
          <th>Data</th>
          <th>Movimentação</th>
          <th>Categoria</th>
          <th>Instituição</th>
          <th className="align-right">Valor</th>
          <th>Tipo</th>
        </tr>
        </thead>

        <tbody>
        {visible.map(item => (
            <tr key={item.id}>

              <td>{dateLabel(item.dataHora)}</td>

              <td>
                  <span className="table-main">
                    {item.tipoTransacao || 'Transação'}
                  </span>
                <small className="table-secondary">
                  {item.modalidade || '—'}
                </small>
              </td>

              <td>{item.categoria || '—'}</td>

              <td>
                {institutions[item.instituicaoOrigem]
                    ?? item.instituicaoOrigem}
              </td>

              <td className={
                  'align-right ' +
                  (item.direcao === 'ENTRADA' ? 'amount-positive' : '')
              }>
                {money(item.valor)}
              </td>

              <td>
                {item.transferenciaMesmoTitular
                    ? 'Entre contas'
                    : item.direcao === 'ENTRADA'
                        ? 'Entrada'
                        : 'Saída'}
              </td>

            </tr>
        ))}
        </tbody>

      </table>
    </div>

    {interactive ? (
        <div className="client-transaction-pagination">

          <span className="live-caption">
            {formatCount(filtered.length)} movimentações
          </span>

          <div>
            <button
                className="button button-secondary"
                disabled={currentPage === 0}
                onClick={() => setPage(currentPage - 1)}
            >
              Anterior
            </button>

            <span>{currentPage + 1} de {pages}</span>

            <button
                className="button button-secondary"
                disabled={currentPage >= pages - 1}
                onClick={() => setPage(currentPage + 1)}
            >
              Próxima
            </button>
          </div>

        </div>
    ) : rows.length > 12 && (
        <p className="live-caption">
          12 movimentações mais recentes de {formatCount(rows.length)} no recorte.
        </p>
    )}
  </>;
}

function Clientes({ onClient, onChat }: { onClient: (cliente: Cliente) => void; onChat: () => void; }) {
  const clients = useQuery(api.clientes);

  const [query, setQuery] = useState('');
  const [consent, setConsent] = useState('all');
  const [investments, setInvestments] = useState('all');
  const [page, setPage] = useState(1);

  type SortField = 'idCliente' | 'idade' | 'openFinance' | 'possuiInvestimentos';

  const [sort, setSort] = useState<{
    field: SortField;
    ascending: boolean;
  }>({
    field: 'idCliente',
    ascending: true,
  });

  const total = clients.data?.length;
  const consented = clients.data?.filter(
      client => client.openFinance
  ).length;
  const invested = clients.data?.filter(
      client => client.possuiInvestimentos
  ).length;

  const share = (value?: number) =>
      total && value != null
          ? percent(value / total * 100) + ' da carteira'
          : undefined;

  const filtered = useMemo(() => {
    return (clients.data ?? [])
        .filter(client =>
            clientIdentifier(client.idCliente)
                .toUpperCase()
                .includes(query.trim().toUpperCase()) &&
            (consent === 'all' ||
                client.openFinance === (consent === 'yes')) &&
            (investments === 'all' ||
                client.possuiInvestimentos === (investments === 'yes'))
        )
        .sort((a, b) => {
          const first = a[sort.field];
          const second = b[sort.field];

          if (first == null && second == null) return 0;
          if (first == null) return 1;
          if (second == null) return -1;

          const comparison = Number(first) - Number(second);

          return sort.ascending ? comparison : -comparison;
        });
  }, [clients.data, query, consent, investments, sort]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  const visibleClients = filtered.slice(
      (currentPage - 1) * pageSize,
      currentPage * pageSize
  );

  function changeSort(field: SortField) {
    setSort(previous => ({
      field,
      ascending: previous.field === field
          ? !previous.ascending
          : true,
    }));
    setPage(1);
  }

  const columns: { field: SortField; label: string }[] = [
    { field: 'idCliente', label: 'Identificador' },
    { field: 'idade', label: 'Idade' },
    { field: 'openFinance', label: 'Open Finance' },
    { field: 'possuiInvestimentos', label: 'Investimentos' },
  ];

  return (
      <div className="reference-page">
        <div className="page-heading-row">
          <ReferenceHeading icon="user">
            Base de clientes
          </ReferenceHeading>

          <button
              className="assistant-access-button"
              onClick={onChat}
          >
            <Icon name="chat" size={17} />
            Consultar assistente
          </button>
        </div>

        <p className="live-caption">
          Consulta dos perfis bancários da carteira, das condições de
          compartilhamento das informações financeiras e dos resultados
          analíticos individuais.
        </p>

        <ReferenceMetrics
            className="macro-metrics financial-metrics financial-metrics-wide clients-metrics"
            items={[
              {
                label: 'Clientes na base',
                value: formatCount(total),
                note: 'Carteira cadastrada',
              },
              {
                label: 'Open Finance habilitado',
                value: formatCount(consented),
                note: share(consented),
              },
              {
                label: 'Possuem investimentos',
                value: formatCount(invested),
                note: share(invested),
              },
            ]}
        />

        <Panel
            className="clients-panel"
            title="Carteira de clientes"
            subtitle="Localize um cliente e acesse sua análise financeira individual."
            action={
              <span className="panel-period">
                {formatCount(total)} clientes na base
              </span>
            }
        >
          <div className="list-toolbar">
            <label className="search-box">
              <Icon name="search" size={16} />
              <input
                  aria-label="Pesquisar clientes"
                  value={query}
                  placeholder="Buscar por identificador"
                  onChange={event => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
              />
            </label>

            <label className="filter-control compact-filter">
              <select
                  aria-label="Filtrar por habilitação de Open Finance"
                  value={consent}
                  onChange={event => {
                    setConsent(event.target.value);
                    setPage(1);
                  }}
              >
                <option value="all">Open Finance</option>
                <option value="yes">Habilitado</option>
                <option value="no">Não habilitado</option>
              </select>
            </label>

            <label className="filter-control compact-filter">
              <select
                  aria-label="Filtrar por investimentos"
                  value={investments}
                  onChange={event => {
                    setInvestments(event.target.value);
                    setPage(1);
                  }}
              >
                <option value="all">Investimentos</option>
                <option value="yes">Possuem investimentos</option>
                <option value="no">Não possuem investimentos</option>
              </select>
            </label>
          </div>

          <DataState query={clients} empty="Nenhum cliente carregado.">
            {filtered.length === 0 ? (
                <EmptyState
                    title="Nenhum cliente encontrado"
                    detail="Ajuste os filtros para consultar outros clientes."
                />
            ) : (
                <>
                  <div className="table-scroll">
                    <table>
                      <thead>
                      <tr>
                        {columns.map(column => (
                            <th
                                key={column.field}
                                aria-sort={
                                  sort.field !== column.field ? 'none' : sort.ascending ? 'ascending' : 'descending'
                                }
                            >
                              <button
                                  className="table-sort-button"
                                  onClick={() => changeSort(column.field)}
                              >
                                {column.label}
                                <span>
                                  {sort.field === column.field ? sort.ascending ? '↑' : '↓' : '↕'}
                                </span>
                              </button>
                            </th>
                        ))}
                        <th>Ficha individual</th>
                      </tr>
                      </thead>

                      <tbody>
                      {visibleClients.map(client => (
                          <tr key={client.id}>
                            <td>
                              <span className="table-main">
                                {clientIdentifier(client.idCliente)}
                              </span>
                            </td>

                            <td>
                              {client.idade == null ? '—' : client.idade + ' anos'}
                            </td>

                            <td>
                              {client.openFinance ? 'Habilitado' : 'Não habilitado'}
                            </td>

                            <td>
                              {client.possuiInvestimentos == null ? '—' : client.possuiInvestimentos ? 'Sim' : 'Não'}
                            </td>

                            <td>
                              <button
                                  className="assistant-access-button table-action"
                                  onClick={() => onClient(client)}
                                  aria-label={'Abrir ficha de ' + clientIdentifier(client.idCliente)}
                              >
                                Ver ficha
                                <span aria-hidden="true">↗</span>
                              </button>
                            </td>
                          </tr>
                      ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="client-explorer-pagination">
                    <span>
                      {formatCount(filtered.length)} clientes encontrados
                    </span>

                    <div className="pagination-controls">
                      <button
                          className="assistant-access-button"
                          disabled={currentPage === 1}
                          onClick={() => setPage(currentPage - 1)}
                      >
                        ‹
                      </button>

                      <span>
                        {currentPage} de {totalPages}
                      </span>

                      <button
                          className="assistant-access-button"
                          disabled={currentPage === totalPages}
                          onClick={() => setPage(currentPage + 1)}
                      >
                        ›
                      </button>
                    </div>
                  </div>
                </>
            )}
          </DataState>
        </Panel>

        <div className="financial-history-section">
          <div className="strategic-insight">
            <h3>
              <Icon name="shield" size={17} />
              Compartilhamento e abrangência das informações
            </h3>

            <p>
              O consentimento simulado do Open Finance permite ampliar a
              análise financeira para além do relacionamento PagBank,
              considerando as informações disponíveis de outras instituições.
            </p>

            <p>
              A ausência de consentimento não impede a análise das
              movimentações realizadas no PagBank, mas limita a abrangência
              das informações consolidadas.
            </p>
          </div>

          <div className="strategic-insight">
            <h3>Inteligência individual</h3>

            <p>
              A ficha individual reúne os indicadores financeiros,
              avaliações preventivas, perfil comportamental, oportunidades
              de relacionamento e perspectivas financeiras disponíveis
              para cada cliente.
            </p>
          </div>

        </div>
      </div>
  );
}

function Inteligencia({cliente, filters, access, onBack, onChat, onUpdated,}: { cliente: Cliente; filters: FiltersProps; access: Permissions; onBack: () => void; onChat: (cliente: Cliente) => void; onUpdated: (cliente: Cliente) => void; }) {
  const { date, period, inicio, fim } = filters;
  const id = cliente.id;

  const cadastro = useQuery(api.cliente, id);
  const [changed, setChanged] = useState<Cliente | null>(null);
  const detail = changed ?? cadastro.data;

  // O cadastro individual confirma o consentimento antes de expor dados externos.
  const consent = detail?.openFinance === true;
  const origin = consent ? filters.origin : 'PAGBANK';

  const accounts = useQuery(
      detail ? api.contas : null, id
  );

  const transactions = useQuery(
      detail ? api.transacoes : null, id, inicio, fim,
  );

  const indicators = useQuery(
      detail && date ? api.indicadoresCliente : null, id, date, period, origin,
  );

  const segment = useQuery(
      detail && date && access.business ? strategicApi.segmentacao : null, id, date,
  );

  const forecast = useQuery(
      detail && date ? strategicApi.previsao : null, id, date
  );

  const observed = useQuery(
      detail && date ? api.indicadoresCliente : null, id, date, 30, 'PAGBANK',
  );

  const risk = useQuery(
      detail && date && access.risk ? strategicApi.riscoFinanceiro : null, id, date,
  );

  const opportunities = useQuery(
      detail && date && access.business ? strategicApi.oportunidades : null, id, date,
  );

  const [updating, setUpdating] = useState(
      false
  );

  const [updateError, setUpdateError] = useState('');

  const displayAccounts = accounts.data?.filter(
      (item) => origin === 'CONSOLIDADA' || item.instituicaoFinanceira === 'PAGBANK',
  );

  const data = indicators.data;

  const previous = observed.data?.status === 'PROCESSADO'
      ? observed.data.resultadoFinanceiro
      : null;

  const predicted = forecast.data?.status === 'PROCESSADO'
      ? forecast.data.resultadoFinanceiroPrevisto
      : null;

  const confirmedOpportunities = opportunities.data?.filter(
      item => item.statusCriterio === 'CONFIRMADO',
  ).length;

  async function updateConsent() {
    if (!detail || updating) return;

    setUpdating(true);
    setUpdateError('');

    try {
      const updated = await api.consentimento(id, !consent);
      setChanged(updated);
      onUpdated(updated);

      if (!updated.openFinance) {
        filters.setOrigin('PAGBANK');
      }

      accounts.reload();
      transactions.reload();
      indicators.reload();
      opportunities.reload();
    } catch (error) {
      setUpdateError(apiMessage(error));
    } finally {
      setUpdating(false);
    }
  }

  return (
      <div className="reference-page client-intelligence-page">

        <span className="client-profile-eyebrow">
          Perfil financeiro individual
        </span>

          <div className="page-heading-row">
            <ReferenceHeading icon="user">
              Inteligência do cliente
            </ReferenceHeading>

            {detail && (
                <button
                    className="assistant-access-button"
                    onClick={() => onChat(detail)}
                >
                  <Icon name="chat" size={17} />
                  Consultar assistente
                </button>
            )}
          </div>

        <p className="live-caption">
          Análise integrada do perfil financeiro, do comportamento bancário
          e das perspectivas individuais de relacionamento, considerando
          os indicadores, as evidências disponíveis e a abrangência financeira
          autorizada pelo cliente.
        </p>

        <DataState query={cadastro} empty="Cadastro do cliente não encontrado.">

          {detail && (
              <>
                {/* Identificação */}

                <Panel title="Identificação do cliente" className="reference-panel">

                  <div className="client-intelligence-identity">
                    <h2>{clientIdentifier(detail.idCliente)}</h2>

                    <StatusPill tone={consent ? 'good' : 'neutral'}>
                      {consent ? 'Open Finance consentido' : 'Somente PagBank'}
                    </StatusPill>
                  </div>

                  <ReferenceMetrics
                      className="macro-metrics client-profile-metrics"
                      items={[
                        {
                          label: 'Idade',
                          value: detail.idade != null
                              ? `${detail.idade} anos`
                              : 'Não informada',
                        },
                        {
                          label: 'Investimentos',
                          value: detail.possuiInvestimentos == null
                              ? 'Não informado'
                              : detail.possuiInvestimentos
                                  ? 'Possui'
                                  : 'Não possui',
                        },
                        {
                          label: 'Compartilhamento de dados',
                          value: consent ? 'Consentido' : 'Não consentido',
                        },
                      ]}
                  />
                </Panel>

                <Filters
                    {...filters}
                    origin={origin}
                    allowConsolidated={consent}
                />

                {/* Desempenho financeiro */}

                <h2 className="history-chart-heading">
                  Desempenho financeiro individual
                </h2>

                <DataState
                    query={indicators}
                    empty="Nenhum indicador processado para este recorte."
                >
                  {data && (
                      <>
                        <ResultStatus status={data.status} />

                        <ReferenceMetrics
                            className="macro-metrics client-financial-metrics"
                            items={[
                              {
                                label: 'Entradas',
                                value: money(data.entradas),
                              },
                              {
                                label: 'Saídas',
                                value: money(data.saidas),
                              },
                              {
                                label: 'Resultado financeiro',
                                value: money(data.resultadoFinanceiro),
                                accent: data.resultadoFinanceiro == null
                                    ? undefined
                                    : data.resultadoFinanceiro < 0
                                        ? 'danger'
                                        : 'lime',
                              },
                              {
                                label: 'Saldo financeiro',
                                value: money(data.saldoConsolidado),
                              },
                            ]}
                        />

                        <div className="client-intelligence-grid">

                          <Panel
                              title="Movimentação financeira"
                              className="reference-panel"
                          >
                            <FinancialMovementBars
                                entradas={data.entradas}
                                saidas={data.saidas}
                            />

                            <StrategicInsight
                                title="Resultado financeiro"
                                paragraphs={[
                                  data.resultadoFinanceiro != null
                                      ? `O resultado financeiro de ${money(data.resultadoFinanceiro)} representa a diferença entre os recursos recebidos e as saídas efetivas do período.`
                                      : 'Resultado financeiro indisponível.',
                                ]}
                            />
                          </Panel>

                          <Panel
                              title="Indicadores complementares"
                              className="reference-panel"
                          >
                            <dl className="case-shares">

                              <div>
                                <dt>Comprometimento das entradas</dt>
                                <dd>{percent(data.comprometimentoEntradas, 2)}</dd>
                              </div>

                              <div>
                                <dt>Capacidade de poupança</dt>
                                <dd>{percent(data.capacidadePoupanca, 2)}</dd>
                              </div>

                              <div>
                                <dt>Ticket médio</dt>
                                <dd>{money(data.ticketMedio)}</dd>
                              </div>

                              <div>
                                <dt>Frequência transacional</dt>
                                <dd>{formatCount(data.frequenciaTransacional)}</dd>
                              </div>

                              <div>
                                <dt>Saldo médio</dt>
                                <dd>{money(data.saldoMedio)}</dd>
                              </div>

                              <div>
                                <dt>Comprometimento com parcelas</dt>
                                <dd>{percent(data.comprometimentoParcelas, 2)}</dd>
                              </div>

                              <div>
                                <dt>Recebimentos recorrentes</dt>
                                <dd>{percent(data.frequenciaRecebimentosRecorrentes, 2)}</dd>
                              </div>

                              <div>
                                <dt>Variação dos recebimentos</dt>
                                <dd>{percent(data.coeficienteVariacaoRecebimentos, 2)}</dd>
                              </div>

                            </dl>

                            <p className="live-caption">
                              {data.comprometimentoEntradas != null
                                  ? `Para cada R$ 100 recebidos, foram registrados ${money(data.comprometimentoEntradas)} em saídas efetivas no período.`
                                  : 'Comprometimento financeiro indisponível.'}
                            </p>
                          </Panel>

                          <Panel
                              title="Despesas por categoria"
                              subtitle="Participação nas saídas financeiras"
                              className="reference-panel"
                          >
                            <PercentageBars values={data.distribuicaoDespesas} />

                            <p className="live-caption">
                              A distribuição permite identificar as principais
                              dimensões de utilização dos recursos financeiros
                              no período analisado.
                            </p>
                          </Panel>

                          <Panel
                              title="Distribuição dos recursos"
                              subtitle={originLabel(origin)}
                              className="reference-panel"
                          >
                            <ResourceDistributionChart
                                values={data.distribuicaoRecursosInstituicao}
                            />

                            <div className="case-consolidated">
                              <span>Saldo na abrangência selecionada</span>
                              <strong>{money(data.saldoConsolidado)}</strong>
                            </div>

                            <p className="live-caption">
                              Os recursos apresentados respeitam a abrangência
                              financeira selecionada e o consentimento vigente.
                            </p>
                          </Panel>

                        </div>
                      </>
                  )}
                </DataState>

                {/* Relacionamento e comportamento */}

                <h2 className="history-chart-heading">
                  Relacionamento e comportamento financeiro
                </h2>

                <div className={
                  access.business
                      ? 'client-intelligence-grid'
                      : 'reference-page'
                }>
                  <Panel
                      title="Contas e instituições"
                      className="reference-panel"
                  >
                    <DataState query={accounts} empty="Sem contas disponíveis.">

                      <div className="account-list">

                        {displayAccounts?.length ? (
                            displayAccounts.map(account => (
                                <div className="account-row" key={account.id}>

                                  <div className="account-logo">
                                    <Icon name="bank" size={17} />
                                  </div>

                                  <div>
                                    <b>
                                      {institutions[account.instituicaoFinanceira]
                                          ?? account.instituicaoFinanceira}
                                    </b>

                                    <small>
                                      {account.tipoConta} · {
                                      account.numeroConta
                                          ? '•••• ' + account.numeroConta.slice(-4)
                                          : '—'
                                    }
                                    </small>
                                  </div>

                                </div>
                            ))
                        ) : (
                            <p className="breakdown-empty">
                              Nenhuma conta no recorte.
                            </p>
                        )}

                      </div>
                    </DataState>

                    <p className="live-caption">
                      As instituições apresentadas correspondem aos
                      relacionamentos disponíveis na abrangência selecionada.
                    </p>
                  </Panel>

                  {access.business && (
                      <Panel
                          title="Segmentação comportamental"
                          subtitle="90 dias · PagBank"
                          className="reference-panel"
                      >
                        <DataState
                            query={segment}
                            empty="Nenhuma segmentação processada."
                        >
                          {segment.data && (
                              <>
                                <div className="client-segment-result">

                                  <span>Perfil identificado</span>

                                  <strong>
                                    {segment.data.segmento ?? 'Indisponível'}
                                  </strong>

                                  <ResultStatus status={segment.data.status} />

                                </div>

                                <p className="live-caption">
                                  A classificação comportamental contextualiza
                                  as características financeiras do cliente
                                  em relação aos segmentos identificados na carteira.
                                  Não representa uma classificação isolada de risco.
                                </p>
                              </>
                          )}
                        </DataState>
                      </Panel>
                  )}
                </div>

                {/* Avaliação preventiva */}

                {access.risk && (
                    <>
                      <h2 className="history-chart-heading">
                        Avaliação preventiva
                      </h2>

                      <Panel
                          title="Risco financeiro individual"
                          subtitle="30 dias · PagBank"
                          className="reference-panel"
                      >
                        <DataState
                            query={risk}
                            empty="Nenhuma avaliação de risco disponível."
                        >
                          {risk.data && <RiskResult data={risk.data} />}
                        </DataState>
                      </Panel>
                    </>
                )}

                {/* Oportunidades */}

                {access.business && (
                    <>
                      <h2 className="history-chart-heading">
                        Oportunidades de relacionamento
                      </h2>

                      <Panel
                          title="Avaliação das oportunidades"
                          subtitle="Critérios comerciais e de acompanhamento financeiro"
                          className="reference-panel"
                      >
                        <DataState
                            query={opportunities}
                            empty="Nenhuma avaliação de oportunidades disponível."
                        >
                          {opportunities.data?.length ? (
                              <OpportunityDetails items={opportunities.data} />
                          ) : (
                              <p className="breakdown-empty">
                                Nenhuma oportunidade retornada.
                              </p>
                          )}
                        </DataState>
                      </Panel>
                    </>
                )}

                {/* Perspectiva financeira */}

                <h2 className="history-chart-heading">
                  Perspectiva financeira
                </h2>

                <Panel
                    title="Perspectiva financeira individual"
                    subtitle="Horizonte de previsão de 30 dias · PagBank"
                    className="reference-panel"
                >
                  <DataState
                      query={forecast}
                      empty="Nenhuma previsão financeira disponível."
                  >
                    <ReferenceMetrics
                        className="client-forecast-metrics"
                        items={[
                          {
                            label: 'Resultado observado',
                            value: money(previous),
                            note: 'Últimos 30 dias',
                          },
                          {
                            label: 'Resultado previsto',
                            value: money(predicted),
                            note: 'Próximos 30 dias',
                          },
                        ]}
                    />

                    {forecast.data && (
                        <ResultStatus status={forecast.data.status} />
                    )}

                    <div className="client-forecast-grid">
                      <div className="client-forecast-chart">
                        <ForecastComparisonChart
                            observed={previous}
                            predicted={predicted}
                        />
                      </div>

                      <StrategicInsight
                          title="Leitura da perspectiva individual"
                          paragraphs={[
                            previous == null || predicted == null
                                ? 'Informações insuficientes para comparar os resultados financeiros.'
                                : predicted > previous
                                    ? `A comparação entre o resultado observado de ${money(previous)} e a estimativa de 
                                    ${money(predicted)} indica uma perspectiva de melhoria do resultado financeiro.`
                                    : predicted < previous
                                        ? `A estimativa de ${money(predicted)} representa uma redução em relação ao resultado 
                                        observado de ${money(previous)}, indicando uma perspectiva de maior pressão financeira.`
                                        : 'A estimativa apresenta manutenção do resultado financeiro em relação ao período observado.',

                            'A perspectiva financeira deve ser interpretada em conjunto com os demais indicadores individuais. ' +
                            'A previsão representa uma estimativa de resultado financeiro, não uma projeção de saldo bancário.',
                          ]}
                      />
                    </div>
                  </DataState>
                </Panel>

                {/* Síntese individual */}

                <Panel
                    title="Síntese financeira individual"
                    className="reference-panel"
                >
                  <div className="strategic-synthesis">

                    <StrategicInsight
                        title="Situação financeira"
                        paragraphs={[
                          data?.resultadoFinanceiro != null
                              ? `O resultado financeiro de ${money(data.resultadoFinanceiro)} permite avaliar o equilíbrio entre os recursos recebidos e as saídas efetivas na abrangência selecionada.`
                              : 'Resultado financeiro indisponível.',
                        ]}
                    />

                    {access.business && (
                        <StrategicInsight
                            title="Comportamento financeiro"
                            paragraphs={[
                              segment.data?.segmento
                                  ? `O perfil comportamental identificado corresponde ao segmento ${segment.data.segmento}, contribuindo para contextualizar as características financeiras do cliente.`
                                  : 'Classificação comportamental indisponível.',
                            ]}
                        />
                    )}

                    {access.risk && (
                        <StrategicInsight
                            title="Acompanhamento preventivo"
                            paragraphs={[
                              risk.data?.classificacao
                                  ? `A avaliação apresenta classificação de risco ${risk.data.classificacao.toLowerCase()}. A interpretação deve considerar os critérios e as evidências individuais disponíveis.`
                                  : 'Avaliação preventiva indisponível.',
                            ]}
                        />
                    )}

                    {access.business && (
                        <StrategicInsight
                            title="Potencial de relacionamento"
                            paragraphs={[
                              confirmedOpportunities != null
                                  ? `Foram identificadas ${formatCount(confirmedOpportunities)} oportunidades com critérios confirmados. Esses resultados subsidiam o acompanhamento bancário, sem representar elegibilidade automática a produtos.`
                                  : 'Avaliação das oportunidades indisponível.',
                            ]}
                        />
                    )}

                    <StrategicInsight
                        title="Perspectiva financeira"
                        paragraphs={[
                          predicted != null
                              ? `O resultado previsto de ${money(predicted)} complementa a compreensão das perspectivas 
                              financeiras para os próximos 30 dias.`
                              : 'Estimativa financeira indisponível.',
                        ]}
                    />

                  </div>

                  <p className="live-caption">
                    As informações constituem subsídios analíticos e devem ser interpretadas em conjunto com as evidências
                    disponíveis, considerando os diferentes recortes financeiros e temporais.
                  </p>
                </Panel>

                {/* Histórico */}

                <h2 className="history-chart-heading">
                  Histórico transacional
                </h2>

                <Panel
                    title="Movimentações financeiras"
                    subtitle={originLabel(origin)}
                    className="reference-panel"
                >
                  <DataState
                      query={transactions}
                      empty="Nenhuma movimentação disponível."
                  >
                    <TransactionsTable
                        transactions={transactions.data ?? []}
                        origin={origin}
                        interactive
                    />
                  </DataState>
                </Panel>

                {/* Consentimento */}

                <Panel
                    title="Gestão do consentimento simulado"
                    className="client-consent-panel"
                >
                  <span className="live-caption">Situação atual</span>

                  <StatusPill tone={consent ? 'good' : 'neutral'}>
                    {consent ? 'Consentido' : 'Não consentido'}
                  </StatusPill>

                  <p className="live-caption">
                    O consentimento determina a abrangência das informações compartilhadas para a análise financeira individual.
                  </p>

                  {access.admin && (
                      <div className="integration-toolbar">

                        <button
                            className="button button-secondary"
                            disabled={updating}
                            onClick={updateConsent}
                        >
                          {updating
                              ? 'Atualizando…'
                              : consent
                                  ? 'Revogar consentimento simulado'
                                  : 'Ativar consentimento simulado'}
                        </button>

                        {changed && !updating && !updateError && (
                            <span role="status">Consentimento atualizado.</span>
                        )}

                        {updateError && <ApiNotice>{updateError}</ApiNotice>}

                      </div>
                  )}
                </Panel>

                <div className="panel-navigation">
                  <button className="text-button" onClick={onBack}>
                    Retornar à base de clientes
                  </button>
                </div>

              </>
          )}
        </DataState>

      </div>
  );
}

function Assistente({ cliente, date, access, onBack }: { cliente: Cliente | null; date: string; access: Permissions; onBack: () => void; }) {
  const greeting = cliente
      ? `Olá! Posso auxiliar na consulta e interpretação dos resultados financeiros do cliente 
      ${clientIdentifier(cliente.idCliente)}, respeitando suas permissões de acesso.\n\nComo posso ajudar?`
      : 'Olá! Sou o assistente de inteligência estratégica da Soreon.\n\nPosso auxiliar na consulta e interpretação ' +
      'dos resultados financeiros, das avaliações preventivas, dos perfis comportamentais e das oportunidades de relacionamento da ' +
      'carteira, respeitando suas permissões de acesso.\n\nComo posso ajudar?';

  const questions = [
    {
      icon: 'chart' as const,
      text: cliente
          ? 'Como está o desempenho financeiro deste cliente?'
          : 'Como está o desempenho financeiro da carteira?',
    },
    ...(access.risk ? [{
      icon: 'shield' as const,
      text: cliente
          ? 'Quais evidências sustentam a avaliação de risco deste cliente?'
          : 'Quais fatores sustentam as avaliações de risco?',
    }] : []),
    ...(access.business ? [{
      icon: 'users' as const,
      text: cliente
          ? 'Qual é o perfil comportamental deste cliente?'
          : 'Quais são os perfis comportamentais identificados?',
    }] : []),
    {
      icon: 'trend' as const,
      text: cliente
          ? 'Quais são as perspectivas financeiras deste cliente?'
          : 'Quais são as perspectivas financeiras da carteira?',
    },
  ];
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<
      { author: 'assistant' | 'user'; text: string }[]
  >([]);
  const [conversationId, setConversationId] = useState(() => crypto.randomUUID());
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const history = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (history.current) {
      history.current.scrollTop = history.current.scrollHeight;
    }
  }, [messages]);

  async function send(event: FormEvent) {
    event.preventDefault();

    const question = input.trim();

    if (!question || !date || sending) return;

    setSending(true);
    setError('');
    setInput('');

    setMessages((current) => [...current, { author: 'user', text: question }]);

    try {
      const { resposta } = await api.conversar(
          conversationId,
          question,
          date,
          cliente?.id,
      );

      if (typeof resposta !== 'string' || !resposta.trim()) {
        throw new Error('O assistente retornou uma resposta vazia.');
      }

      setMessages((current) => [...current, { author: 'assistant', text: resposta }]);
    } catch (reason) {
      setMessages((current) => current.slice(0, -1));
      setInput(question);

      setError(
          reason instanceof ApiError && reason.status === 404
              ? 'O assistente virtual não está disponível nesta versão da API. A mensagem foi preservada.'
              : apiMessage(reason),
      );
    } finally {
      setSending(false);
    }
  }

  return (
      <div className="reference-page">
        <div className="page-heading-row">
          <ReferenceHeading icon="chat">
            Assistente
          </ReferenceHeading>

          {cliente && (
              <button
                  className="assistant-access-button"
                  onClick={onBack}
              >
                Voltar à ficha
              </button>
          )}
        </div>

        <p className="live-caption">
          Consulta e interpretação contextualizada dos resultados
          financeiros e estratégicos da carteira.
        </p>

        <section className="chat-panel">
          <div className="chat-top">
            <h3>Assistente de inteligência estratégica</h3>

            <button
                className="assistant-access-button"
                disabled={sending}
                onClick={() => {
                  setConversationId(crypto.randomUUID());
                  setMessages([]);
                  setInput('');
                  setError('');
                }}
            >
              <Icon name="chat" size={16} />
              Nova conversa
            </button>
          </div>

          <div className="chat-context">
          <span>
            <Icon name="users" size={16} />
            {cliente
                ? clientIdentifier(cliente.idCliente)
                : 'Consulta geral da carteira'}
          </span>

            <span>
            <Icon name="calendar" size={16} />
              {dateLabel(date)}
          </span>

            <span>
            <Icon name="bank" size={16} />
            PagBank
          </span>
          </div>

          <div
              className="chat-messages"
              ref={history}
              role="log"
              aria-label="Histórico da conversa"
          >
            {[{ author: 'assistant', text: greeting }, ...messages]
                .map((message, index) => (
                    <div
                        className={'chat-message message-' + message.author}
                        key={index}
                    >
                      <div className="chat-author">
                        {message.author === 'assistant'
                            ? 'Assistente'
                            : 'Você'}
                      </div>

                      <div className="chat-bubble">
                        {message.author === 'assistant' ? (
                            <div className="chat-markdown">
                              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {message.text}
                              </ReactMarkdown>
                            </div>
                        ) : (
                            <p>{message.text}</p>
                        )}
                      </div>
                    </div>
                ))}

            {sending && (
                <p role="status" className="live-caption">
                  Consultando o assistente…
                </p>
            )}
          </div>

          {messages.length === 0 && (
              <div className="chat-suggestions">
                <span>Perguntas sugeridas</span>

                {questions.map(question => (
                    <button
                        key={question.text}
                        disabled={sending}
                        onClick={() => setInput(question.text)}
                    >
                      <Icon name={question.icon} size={20} />
                      {question.text}
                    </button>
                ))}
              </div>
          )}

          {error && <ApiNotice>{error}</ApiNotice>}

          <form className="chat-input-row" onSubmit={send}>
            <input
                value={input}
                onChange={event => setInput(event.target.value)}
                disabled={sending}
                placeholder="Escreva sua pergunta sobre os dados da carteira..."
                aria-label="Mensagem para o assistente"
            />

            <button
                className="button button-primary"
                type="submit"
                disabled={sending || !input.trim() || !date}
            >
              Enviar <Icon name="send" size={16} />
            </button>
          </form>

          <div className="chat-disclaimer">
            {date
                ? 'As respostas são geradas por inteligência artificial e devem ser interpretadas como apoio à tomada de decisão.'
                : 'Selecione uma data de referência para enviar a mensagem.'}
          </div>
        </section>

        <div className="financial-history-section">
          <div className="strategic-insight">
            <h3>
              <Icon name="lightbulb" size={18} />
              Sobre o assistente
            </h3>

            <p>
              O assistente de inteligência estratégica da Soreon oferece uma interface conversacional para consulta,
              interpretação e contextualização das informações financeiras e estratégicas disponibilizadas pela plataforma.
            </p>

            <p>
              Sua finalidade é facilitar a compreensão dos indicadores financeiros, das avaliações de risco, dos perfis
              comportamentais, das oportunidades de relacionamento e das perspectivas financeiras, respeitando a abrangência
              das informações disponíveis e as permissões do profissional autenticado.
            </p>

            <div className="chat-about-disclaimer">
              <p>
                As respostas geradas por inteligência artificial
                constituem subsídios analíticos de apoio à tomada de
                decisão. Não substituem a avaliação profissional,
                não representam decisões automatizadas e devem ser
                interpretadas considerando o contexto e as limitações
                dos dados analisados.
              </p>
            </div>
          </div>
        </div>
      </div>
  );
}

export default App;