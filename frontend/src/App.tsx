import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { api, authenticationRequired, inicioDoPeriodo, localDateToday, perfilDoToken } from './api';
import type { Cliente, OrigemDados, Perfil, Periodo, Transacao } from './api';
import { AdminPanel } from './AdminPanel';
import { clientIdentifier } from './clientIdentifier';
import { ApiError, apiMessage, sessionExpiredEvent, setApiToken } from './http';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ClientPicker, DataState, ForecastResult, Forecasts, HorizontalBreakdown, MovementComparison,
  OpportunityDetails,  Opportunities, ResultStatus, RiskResult, Risks, Segmentation, StrategicHeading,
  dateLabel, formatCount, originLabel,} from './StrategicPanels';
import { strategicApi } from './strategicApi';
import { ApiNotice, EmptyState, Icon, PageHeading, Panel, ReferenceHeading, StatusPill, money, percent } from './ui';
import type { IconName } from './ui';
import { useQuery } from './useQuery';
import { KpiCard } from './components/analytics/KpiCard';
import {chartColors, segmentationColors, priorityColors,} from './components/charts/BaseChart';
import { FinancialHistoryChart } from './components/charts/FinancialHistoryChart';
import { ResourceDistributionChart } from './components/charts/ResourceDistributionChart';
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
    admin,
    dashboard,
    risk: dashboard || perfil === 'ANALISTA_DE_RISCOS',
    business: dashboard || perfil === 'ANALISTA_DE_NEGOCIOS',
  };
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
      <div className={'brand ' + (compact ? 'brand-compact' : '')}>
        <div>
          <div className="brand-name">
            Sôreon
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

function Login({onEnter, expired,}: {
  onEnter: (session: Session, token: string | null) => void;
  expired: boolean;
}) {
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

function Workspace({access, onLogout,}: {
  access: Permissions;
  onLogout: () => void;
}) {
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

  const strategic =
      screen === 'riscos' ||
      screen === 'segmentacao' ||
      screen === 'previsoes' ||
      screen === 'oportunidades';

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
                />
            )}

            {screen === 'admin' && access.admin && (
                <>
                  <ReferenceHeading icon="settings">Administração</ReferenceHeading>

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
                              ...(days ? { period: days } : {}),
                            };
                          });

                          updated.admin = {
                            ...updated.admin,
                            date: value,
                            ...(days ? { period: days } : {}),
                          };

                          return updated;
                        });
                      }}
                  />
                </>
            )}

            {screen === 'clientes' && <Clientes onClient={goToClient} />}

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

            {strategic && (
                <>
                  <StrategicHeading screen={screen} />

                  <div className="integration-toolbar">
                    <ReferenceDate date={date} setDate={filters.setDate} />
                  </div>
                </>
            )}

            {screen === 'riscos' && access.risk && <Risks {...selection} />}

            {screen === 'segmentacao' && access.business && <Segmentation {...selection} />}

            {screen === 'previsoes' && <Forecasts {...selection} onChat={openChat} />}

            {screen === 'oportunidades' && access.business && <Opportunities {...selection} />}

            {screen === 'assistente' && (
                <>
                  <div className="integration-toolbar">
                    <ReferenceDate date={date} setDate={filters.setDate} />
                  </div>

                  <Assistente
                      key={[(chatClient?.id ?? 'carteira'), date].join(':')}
                      cliente={chatClient}
                      date={date}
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

function Filters({
                   period, setPeriod, origin, setOrigin, inicio, fim,
                   setInicio, setFim, allowConsolidated = true,
                 }: FiltersProps & { allowConsolidated?: boolean }) {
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
            <option value="CONSOLIDADA" disabled={!allowConsolidated}>
              Visão integrada — Open Finance
            </option>
          </select>
        </label>
      </div>
  );
}

type ReferenceMetric = {
  label: string;
  value: string;
  note?: string;
  accent?: 'lime' | 'danger' | 'gradient';
  onClick?: () => void;
};

function ReferenceMetrics({items, className,}: {
  items: ReferenceMetric[];
  className: string;
}) {
  return (
      <div className={'analytics-kpi-grid ' + className}>
        {items.map((item) => {
          const accent =
              item.accent === 'danger'
                  ? 'danger'
                  : item.accent === 'lime'
                      ? 'lime'
                      : item.accent === 'gradient'
                          ? 'mint'
                          : 'neutral';

          const card = (
              <KpiCard
                  label={item.label}
                  value={item.value}
                  description={item.note}
                  accent={accent}
              />
          );

          return item.onClick ? (
              <button
                  key={item.label}
                  type="button"
                  className="analytics-kpi-button"
                  onClick={item.onClick}
              >
                {card}
              </button>
          ) : (
              <div key={item.label}>{card}</div>
          );
        })}
      </div>
  );
}

const institutions: Record<string, string> = {
  PAGBANK: 'PagBank',
  BANCO2: 'Banco 2',
  BANCO3: 'Banco 3',
  BANCO4: 'Banco 4',
};

function StrategicInsight({title, paragraphs,}: {
  title: string;
  paragraphs: string[];
}) {
  return (
      <div className="strategic-insight">
        <h3>
          <Icon name="lightbulb" size={20} />
          {title}
        </h3>

        {paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
        ))}
      </div>
  );
}

function CompositionBar({items,}: {
  items: {
    label: string;
    value: number;
    color: string;
  }[];
}) {
  const total = items.reduce(
      (sum, item) => sum + item.value, 0
  );

  if (!total) {
    return (
        <p className="breakdown-empty">
          Sem distribuição disponível.
        </p>
    );
  }

  return (
      <div className="composition-bar">
        <div className="composition-bar-track">
          {items.map(item => (
              <div
                  key={item.label}
                  style={{
                    width: `${item.value / total * 100}%`,
                    backgroundColor: item.color,
                  }}
                  title={`${item.label}: ${formatCount(item.value)}`}
              />
          ))}
        </div>

        <div className="distribution-legend">
          {items.map(item => (
              <div
                  className="distribution-legend-row"
                  key={item.label}
              >
                <span
                    className="distribution-legend-marker"
                    style={{ backgroundColor: item.color }}
                />

                <span>{item.label}</span>

                <strong>{formatCount(item.value)}</strong>

                <span className="distribution-legend-percent">
                  {percent(item.value / total * 100)}
                </span>
              </div>
          ))}
        </div>
      </div>
  );
}

function ReferenceDashboard({filters, onChat, onNavigate,}: {
  filters: FiltersProps;
  onChat: () => void;
  onNavigate: (tela: Tela) => void;
}) {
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
          : 'Visão integrada — Open Finance');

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
      <div className="reference-page">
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
                    {[
                      {
                        label: 'Entradas efetivas',
                        value: data.entradas,
                        color: chartColors.mint,
                      },
                      {
                        label: 'Saídas efetivas',
                        value: data.saidas,
                        color: chartColors.lime,
                      },
                    ].map((item) => (
                        <div key={item.label}>
                          <div className="overview-movement-label">
                            <span>{item.label}</span>
                            <strong>{money(item.value)}</strong>
                          </div>

                          <div className="movement-track">
                            <div
                                style={{
                                  width: `${item.value / Math.max(
                                      data.entradas ?? 0,
                                      data.saidas ?? 0,
                                      1
                                  ) * 100}%`,
                                  backgroundColor: item.color,
                                }}
                            />
                          </div>
                        </div>
                    ))}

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

function PriorityBars({values,}: {
  values?: Record<string, number> | null;
}) {
  const levels = ['Alta', 'Média', 'Baixa', 'Indeterminada'];

  const total = levels.reduce(
      (sum, level) => sum + (values?.[level] ?? 0),
      0
  );

  if (!values || !total) {
    return <p className="live-caption">
      Sem prioridades disponíveis.
    </p>;
  }

  return (
      <div className="priority-bars">
        {levels.map(level => {
          const count = values[level] ?? 0;
          const percentage = count / total * 100;

          return (
              <div key={level}>
                <div className="priority-bar-label">
                  <span>{level}</span>
                  <span>{formatCount(count)} · {percent(percentage)}</span>
                </div>

                <div className="priority-bar-track">
                  <div
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: priorityColors[level],
                      }}
                  />
                </div>
              </div>
          );
        })}
      </div>
  );
}

function Analises({filters, access, onClient, onNavigate,}: {
  filters: FiltersProps;
  access: Permissions;
  onClient: (cliente: Cliente) => void;
  onNavigate: (tela: Tela) => void;
}) {
  const { date, period, origin, inicio, fim } = filters;
  const [selected, setSelected] = useState(0);

  const clients = useQuery(api.clientes);
  const client = clients.data?.find((item) => item.id === selected);
  const effectiveOrigin = client?.openFinance ? origin : 'PAGBANK';
  const wallet = useQuery(date && access.dashboard ? api.carteira : null, date, period, origin,);

  const individual = useQuery(
      date && client && !access.dashboard ? api.indicadoresCliente : null,
      selected, date, period, effectiveOrigin,
  );

  const indicators = access.dashboard ? wallet : individual;
  const transactions = useQuery(client ? api.transacoes : null, selected, inicio, fim,);
  const data = indicators.data;

  return (
      <div className="reference-page reference-analysis">
        <ReferenceHeading icon="trend">Desempenho financeiro</ReferenceHeading>

        <p className="live-caption">
          {access.dashboard
              ? 'Análise da movimentação, dos recursos e do desempenho financeiro da carteira.'
              : 'Consulta dos indicadores financeiros individuais dos clientes.'}
        </p>

        <Filters
            {...filters}
            origin={access.dashboard ? origin : effectiveOrigin}
            allowConsolidated={access.dashboard || client?.openFinance === true}
        />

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

        <DataState
            query={indicators}
            empty={
              !access.dashboard && !client
                  ? 'Selecione um cliente para consultar os indicadores.'
                  : 'Sem indicadores para a data, período e origem selecionados.'
            }
        >
          <ReferenceMetrics
              className="reference-totals"
              items={[
                {
                  label: 'Entradas efetivas',
                  value: money(data?.entradas),
                  note: percent(data?.variacaoEntradas),
                  accent: 'lime',
                },
                {
                  label: 'Saídas efetivas',
                  value: money(data?.saidas),
                  note: percent(data?.variacaoSaidas),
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
                              : 'gradient',
                },
              ]}
          />

          <Panel
              className="reference-panel"
              title="Movimentação financeira"
              subtitle={period + ' dias · ' + originLabel(data?.origemDados ?? origin)}
          >
            <div className="financial-movement-grid">
              <div className="financial-movement-bars">
                <h3>Entradas e saídas</h3>

                <p className="live-caption">
                  Comparação dos recursos recebidos e das saídas efetivas.
                </p>

                {data?.entradas != null && data?.saidas != null ? (
                    <>
                      {[
                        {
                          label: 'Entradas',
                          value: data.entradas,
                          color: chartColors.mint,
                        },
                        {
                          label: 'Saídas',
                          value: data.saidas,
                          color: chartColors.lime,
                        },
                      ].map((item) => (
                          <div key={item.label}>
                            <span>{item.label}</span>
                            <strong>{money(item.value)}</strong>

                            <div className="movement-track">
                              <div
                                  style={{
                                    width: `${item.value / Math.max(
                                        data.entradas ?? 0,
                                        data.saidas ?? 0,
                                        1
                                    ) * 100}%`,
                                    backgroundColor: item.color,
                                  }}
                              />
                            </div>
                          </div>
                      ))}

                      <div className="movement-margin">
                        <span>Margem financeira</span>
                        <strong>{percent(data.capacidadePoupanca)}</strong>
                      </div>
                    </>
                ) : (
                    <p>Movimentação financeira indisponível.</p>
                )}
              </div>

              <div>
                <h3>Composição do resultado</h3>

                <p className="live-caption">
                  Demonstração das entradas, saídas e resultado financeiro.
                </p>

                <MovementComparison
                    entradas={data?.entradas}
                    saidas={data?.saidas}
                    showSummary={false}
                />
              </div>
            </div>

            <dl className="reference-volume-summary">
              <div>
                <dt>Saldo</dt>
                <dd>{money(data?.saldoConsolidado)}</dd>
              </div>
              <div>
                <dt>Ticket médio</dt>
                <dd>{money(data?.ticketMedio)}</dd>
              </div>
              <div>
                <dt>Comprometimento das entradas</dt>
                <dd>{percent(data?.comprometimentoEntradas)}</dd>
              </div>
            </dl>

            <HorizontalBreakdown values={data?.distribuicaoDespesas} />
          </Panel>
        </DataState>

        <Panel
            title="Evolução histórica financeira"
            subtitle={
                'Até seis referências mensais · Janelas de 30 dias · ' +
                originLabel(access.dashboard ? origin : effectiveOrigin)
            }
            className="reference-panel"
        >
          <FinancialHistoryChart
              date={date}
              origin={access.dashboard ? origin : effectiveOrigin}
              wallet={access.dashboard}
              clientId={access.dashboard ? undefined : client?.id}
          />
        </Panel>

        <Panel
            title="Movimentações do cliente"
            subtitle={period + ' dias · ' + originLabel(effectiveOrigin)}
            action={
                client && (
                    <button className="text-button" onClick={() => onClient(client)}>
                      Abrir ficha
                    </button>
                )
            }
        >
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
        </Panel>
      </div>
  );
}

function TransactionsTable({transactions, origin,}: {
  transactions: Transacao[];
  origin: OrigemDados;
}) {
  const rows = transactions
      .filter((item) => origin === 'CONSOLIDADA' || item.instituicaoOrigem === 'PAGBANK')
      .sort((first, second) => second.dataHora.localeCompare(first.dataHora));

  if (!rows.length) {
    return <p className="breakdown-empty">Nenhuma transação para este recorte.</p>;
  }

  return (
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
          {rows.slice(0, 12).map((item) => (
              <tr key={item.id}>
                <td>{dateLabel(item.dataHora)}</td>
                <td>
                  <span className="table-main">{item.tipoTransacao || 'Transação'}</span>
                  <small className="table-secondary">{item.modalidade || '—'}</small>
                </td>
                <td>{item.categoria || '—'}</td>
                <td>{institutions[item.instituicaoOrigem] ?? item.instituicaoOrigem}</td>
                <td
                    className={
                        'align-right ' + (item.direcao === 'ENTRADA' ? 'amount-positive' : '')
                    }
                >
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

        {rows.length > 12 && (
            <p className="live-caption">
              12 movimentações mais recentes de {formatCount(rows.length)} no recorte.
            </p>
        )}
      </div>
  );
}

function Clientes({ onClient }: { onClient: (cliente: Cliente) => void }) {
  const clients = useQuery(api.clientes);
  const [query, setQuery] = useState('');
  const [consent, setConsent] = useState('all');

  const filtered = useMemo(
      () =>
          (clients.data ?? []).filter(
              (client) =>
                  clientIdentifier(client.idCliente).toUpperCase().includes(query.trim().toUpperCase()) &&
                  (consent === 'all' || client.openFinance === (consent === 'yes')),
          ),
      [clients.data, query, consent],
  );

  return (
      <>
        <PageHeading
            eyebrow="BASE DE CLIENTES"
            title="Base de clientes"
            description="Consulte os perfis bancários por identificador e acesse os resultados financeiros individuais."
            right={
              <div className="page-stat">
                <strong>{formatCount(clients.data?.length)}</strong>
                <span>clientes na base</span>
              </div>
            }
        />

        <div className="clients-summary">
          <div>
            <span className="summary-dot dot-mint" />
            <div>
              <strong>{formatCount(clients.data?.filter((item) => item.openFinance).length)}</strong>
              <small>Open Finance ativo</small>
            </div>
          </div>

          <div>
            <span className="summary-dot dot-lime" />
            <div>
              <strong>
                {formatCount(clients.data?.filter((item) => item.possuiInvestimentos).length)}
              </strong>
              <small>Possuem investimentos</small>
            </div>
          </div>
        </div>

        <Panel
            className="clients-panel"
            title="Carteira de clientes"
            action={
              <span className="panel-period">{formatCount(filtered.length)} resultados</span>
            }
        >
          <div className="list-toolbar">
            <label className="search-box">
              <Icon name="search" size={16} />
              <input
                  aria-label="Pesquisar clientes"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar por identificador"
              />
            </label>

            <label className="filter-control compact-filter">
              <Icon name="filter" size={15} />
              <select
                  aria-label="Filtrar por consentimento"
                  value={consent}
                  onChange={(event) => setConsent(event.target.value)}
              >
                <option value="all">Todos os consentimentos</option>
                <option value="yes">Open Finance ativo</option>
                <option value="no">Sem Open Finance</option>
              </select>
            </label>
          </div>

          <DataState query={clients} empty="Nenhum cliente carregado.">
            {filtered.length === 0 ? (
                <EmptyState
                    title="Nenhum cliente encontrado"
                    detail="Ajuste os filtros ou verifique se a base foi importada."
                />
            ) : (
                <div className="table-scroll">
                  <table>
                    <thead>
                    <tr>
                      <th>Identificador do cliente</th>
                      <th>Idade</th>
                      <th>Open Finance</th>
                      <th>Investimentos</th>
                      <th />
                    </tr>
                    </thead>

                    <tbody>
                    {filtered.map((client) => (
                        <tr key={client.id}>
                          <td>
                        <span className="client-avatar small">
                          <Icon name="user" size={16} />
                        </span>
                            <span className="table-main client-identifier">
                          {clientIdentifier(client.idCliente)}
                        </span>
                          </td>

                          <td>{client.idade == null ? '—' : client.idade + ' anos'}</td>

                          <td>
                            <StatusPill tone={client.openFinance ? 'good' : 'neutral'}>
                              {client.openFinance ? 'Consentido' : 'Não consentido'}
                            </StatusPill>
                          </td>

                          <td>
                            {client.possuiInvestimentos == null
                                ? '—'
                                : client.possuiInvestimentos
                                    ? 'Sim'
                                    : 'Não'}
                          </td>

                          <td>
                            <button
                                className="row-open"
                                onClick={() => onClient(client)}
                                aria-label={'Abrir ' + clientIdentifier(client.idCliente)}
                            >
                              <Icon name="arrow" size={15} />
                            </button>
                          </td>
                        </tr>
                    ))}
                    </tbody>
                  </table>
                </div>
            )}
          </DataState>
        </Panel>
      </>
  );
}

function Inteligencia({cliente, filters, access, onBack, onChat, onUpdated,}: {
  cliente: Cliente;
  filters: FiltersProps;
  access: Permissions;
  onBack: () => void;
  onChat: (cliente: Cliente) => void;
  onUpdated: (cliente: Cliente) => void;
}) {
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
      <>
        <PageHeading
            eyebrow="PERFIL FINANCEIRO"
            title="Inteligência do cliente"
            description="Histórico, consentimento e indicadores em contexto individual."
            right={
              <>
                <button className="button button-secondary" onClick={onBack}>
                  <Icon name="users" size={15} /> Lista de clientes
                </button>

                {detail && (
                    <button className="button button-primary" onClick={() => onChat(detail)}>
                      <Icon name="chat" size={15} /> Conversar com o assistente virtual
                    </button>
                )}
              </>
            }
        />

        <DataState query={cadastro} empty="Cadastro do cliente não encontrado.">
          {detail && (
              <div className="live-page">
                <div className="customer-profile">
                  <div className="customer-avatar">
                    <Icon name="user" size={28} />
                  </div>

                  <div className="customer-main">
                    <div>
                      <h2 className="client-identifier">{clientIdentifier(detail.idCliente)}</h2>
                      <StatusPill tone={consent ? 'good' : 'neutral'}>
                        {consent ? 'Open Finance consentido' : 'Somente PagBank'}
                      </StatusPill>
                    </div>

                    <p>
                      {detail.idade != null && detail.idade + ' anos · '}
                      {formatCount(displayAccounts?.length)} contas no recorte
                    </p>
                  </div>

                  <div className="customer-investment">
                    <span className="eyebrow">INVESTIMENTOS</span>
                    <strong>
                      {detail.possuiInvestimentos == null
                          ? 'Não informado'
                          : detail.possuiInvestimentos
                              ? 'Possui'
                              : 'Não possui'}
                    </strong>
                  </div>
                </div>

                <Filters {...filters} origin={origin} allowConsolidated={consent} />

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

                <Panel
                    title="Indicadores financeiros"
                    subtitle={period + ' dias · ' + originLabel(origin)}
                    className="case-panel"
                >
                  <DataState
                      query={indicators}
                      empty="Nenhum indicador processado para este recorte."
                  >
                    {data && (
                        <>
                          <ResultStatus status={data.status} />

                          <ReferenceMetrics
                              className="case-financial-metrics"
                              items={[
                                { label: 'Entradas', value: money(data.entradas), accent: 'lime' },
                                { label: 'Saídas', value: money(data.saidas) },
                                {
                                  label: 'Resultado',
                                  value: money(data.resultadoFinanceiro),
                                  accent:
                                      data.resultadoFinanceiro == null
                                          ? undefined
                                          : data.resultadoFinanceiro < 0
                                              ? 'danger'
                                              : 'gradient',
                                },
                                {
                                  label: 'Saldo',
                                  value: money(data.saldoConsolidado),
                                  accent:
                                      data.saldoConsolidado == null
                                          ? undefined
                                          : data.saldoConsolidado < 0
                                              ? 'danger'
                                              : 'lime',
                                },
                              ]}
                          />

                          <div className="case-summary">
                            <section>
                              <h3>Despesas por categoria</h3>
                              <HorizontalBreakdown values={data.distribuicaoDespesas} />
                            </section>

                            <section>
                              <h3>Recursos por instituição</h3>
                              <ResourceDistributionChart values={data.distribuicaoRecursosInstituicao} />
                            </section>
                          </div>

                          <dl className="live-facts live-facts-grid">
                            <div>
                              <dt>Comprometimento das entradas</dt>
                              <dd>{percent(data.comprometimentoEntradas, 2)}</dd>
                            </div>
                            <div>
                              <dt>Comprometimento com parcelas</dt>
                              <dd>{percent(data.comprometimentoParcelas, 2)}</dd>
                            </div>
                            <div>
                              <dt>Frequência de recebimentos recorrentes</dt>
                              <dd>{percent(data.frequenciaRecebimentosRecorrentes, 2)}</dd>
                            </div>
                            <div>
                              <dt>Variação dos recebimentos</dt>
                              <dd>{percent(data.coeficienteVariacaoRecebimentos, 2)}</dd>
                            </div>
                          </dl>
                        </>
                    )}
                  </DataState>
                </Panel>

                <div className="dashboard-grid-main">
                  <Panel title="Contas e instituições" subtitle={originLabel(origin)}>
                    <DataState query={accounts} empty="Sem contas disponíveis.">
                      <div className="account-list">
                        {displayAccounts?.length ? (
                            displayAccounts.map((account) => (
                                <div className="account-row" key={account.id}>
                                  <div className="account-logo">
                                    <Icon name="bank" size={17} />
                                  </div>

                                  <div>
                                    <b>
                                      {institutions[account.instituicaoFinanceira] ??
                                          account.instituicaoFinanceira}
                                    </b>
                                    <small>
                                      {account.tipoConta} ·{' '}
                                      {account.numeroConta
                                          ? '•••• ' + account.numeroConta.slice(-4)
                                          : '—'}
                                    </small>
                                  </div>
                                </div>
                            ))
                        ) : (
                            <p className="breakdown-empty">Nenhuma conta no recorte.</p>
                        )}
                      </div>
                    </DataState>
                  </Panel>

                  {access.business && (
                      <Panel title="Segmentação comportamental" subtitle="90 dias · PagBank">
                        <DataState
                            query={segment}
                            empty="Nenhuma segmentação processada para esta data."
                        >
                          {segment.data && (
                              <>
                                <p>{segment.data.segmento || 'Segmento indisponível'}</p>
                                <ResultStatus status={segment.data.status} />
                              </>
                          )}
                        </DataState>
                      </Panel>
                  )}
                </div>

                <Panel title="Histórico transacional" subtitle={period + ' dias · ' + originLabel(origin)}>
                  <DataState
                      query={transactions}
                      empty="Selecione uma data para consultar movimentações."
                  >
                    <TransactionsTable
                        transactions={transactions.data ?? []}
                        origin={origin}
                    />
                  </DataState>
                </Panel>

                <div className="case-summary">
                  <Panel title="Previsão financeira" subtitle="Estimativa · PagBank">
                    <DataState
                        query={forecast}
                        empty="Nenhuma previsão processada para esta data."
                    >
                      {forecast.data && <ForecastResult data={forecast.data} />}
                    </DataState>
                  </Panel>

                  {access.risk && (
                      <Panel title="Risco financeiro" subtitle="Avaliação individual">
                        <DataState
                            query={risk}
                            empty="Nenhuma avaliação de risco para esta data."
                        >
                          {risk.data && <RiskResult data={risk.data} />}
                        </DataState>
                      </Panel>
                  )}
                </div>

                {access.business && (
                    <Panel title="Oportunidades do cliente">
                      <DataState
                          query={opportunities}
                          empty="Nenhuma avaliação de oportunidades para esta data."
                      >
                        {opportunities.data?.length ? (
                            <OpportunityDetails items={opportunities.data} />
                        ) : (
                            <p className="breakdown-empty">Nenhuma oportunidade retornada.</p>
                        )}
                      </DataState>
                    </Panel>
                )}
              </div>
          )}
        </DataState>
      </>
  );
}

const clientQuestions = [
  'Quais são as entradas e saídas?',
  'Qual é o resultado financeiro?',
  'Quais evidências sustentam a avaliação deste cliente?',
];

function Assistente({cliente, date, onBack,}: { cliente: Cliente | null; date: string; onBack: () => void;
}) {
  const greeting = cliente
      ? 'Posso ajudar a interpretar os resultados financeiros do cliente ' +
      clientIdentifier(cliente.idCliente) +
      '.'
      : 'Olá, sou seu assistente virtual. Faça uma pergunta sobre os resultados da carteira.';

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
      <>
        <PageHeading
            eyebrow="ASSISTENTE CONVERSACIONAL"
            title="Converse com seus dados"
            description="Interprete indicadores e avaliações do recorte PagBank."
            right={
                cliente && (
                    <button className="button button-secondary" onClick={onBack}>
                      Voltar à ficha
                    </button>
                )
            }
        />

        <section className="chat-panel">
          <div className="chat-top">
            <div className="chat-assistant-mark">
              <Icon name="spark" size={20} />
            </div>

            <div>
              <b>Assistente virtual</b>
              <small>
                {cliente ? clientIdentifier(cliente.idCliente) : 'Consulta geral'} ·{' '}
                {dateLabel(date)}
              </small>
            </div>

            <button
                className="text-button"
                disabled={sending}
                onClick={() => {
                  setConversationId(crypto.randomUUID());
                  setMessages([]);
                  setInput('');
                  setError('');
                }}
            >
              Nova conversa
            </button>
          </div>

          <div
              className="chat-messages"
              ref={history}
              role="log"
              aria-label="Histórico da conversa"
          >
            {[{ author: 'assistant', text: greeting }, ...messages].map((message, index) => (
                <div className={'chat-message message-' + message.author} key={index}>
                  <div className="chat-message-avatar">
                    {message.author === 'assistant' ? (
                        <Icon name="spark" size={15} />
                    ) : (
                        <Icon name="user" size={15} />
                    )}
                  </div>

                  <div className="chat-bubble">
                    <div className="chat-author">
                      {message.author === 'assistant' ? 'Assistente' : 'Você'}
                    </div>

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

          {cliente && (
              <div className="chat-suggestions">
                <span>Perguntas sugeridas</span>

                {clientQuestions.map((suggestion) => (
                    <button
                        key={suggestion}
                        disabled={sending}
                        onClick={() => setInput(suggestion)}
                    >
                      {suggestion}
                    </button>
                ))}
              </div>
          )}

          {error && <ApiNotice>{error}</ApiNotice>}

          <form className="chat-input-row" onSubmit={send}>
            <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                disabled={sending}
                placeholder="Escreva sua pergunta…"
                aria-label="Mensagem para o assistente"
            />

            <button
                className="button button-primary"
                type="submit"
                disabled={sending || !input.trim() || !date}
            >
              <Icon name="send" size={15} /> Enviar
            </button>
          </form>

          <div className="chat-disclaimer">
            {date
                ? 'As respostas apoiam a análise da equipe.'
                : 'Selecione uma data de referência para enviar a mensagem.'}
          </div>
        </section>
      </>
  );
}

export default App;