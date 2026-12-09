import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { api, localDateToday, type Cliente, type Indicadores, type OrigemDados, type Periodo, type Transacao } from './api';

type Tela = 'dashboard' | 'analises' | 'clientes' | 'inteligencia' | 'riscos' | 'previsoes' | 'oportunidades' | 'euboulia';
type IconName = 'grid' | 'chart' | 'users' | 'user' | 'shield' | 'trend' | 'spark' | 'chat' | 'search' | 'bell' | 'arrow' | 'download' | 'refresh' | 'clock' | 'wallet' | 'card' | 'check' | 'warning' | 'send' | 'filter' | 'bank' | 'logout';

const nav: { id: Tela; label: string; icon: IconName; group: string }[] = [
  { id: 'dashboard', label: 'Visão geral', icon: 'grid', group: 'PLATAFORMA' },
  { id: 'analises', label: 'Análises financeiras', icon: 'chart', group: 'PLATAFORMA' },
  { id: 'clientes', label: 'Clientes', icon: 'users', group: 'RELACIONAMENTO' },
  { id: 'inteligencia', label: 'Inteligência do cliente', icon: 'user', group: 'RELACIONAMENTO' },
  { id: 'riscos', label: 'Riscos e fraudes', icon: 'shield', group: 'INTELIGÊNCIA' },
  { id: 'previsoes', label: 'Previsões', icon: 'trend', group: 'INTELIGÊNCIA' },
  { id: 'oportunidades', label: 'Oportunidades', icon: 'spark', group: 'INTELIGÊNCIA' },
  { id: 'euboulia', label: 'Euboulia', icon: 'chat', group: 'INTELIGÊNCIA' },
];

const demoRisks = [
  { id: 'TX-94831', client: 'Marina Costa', category: 'Pix · destino novo', amount: 4280, score: 0.92, level: 'Alto', time: 'Hoje, 10:42' },
  { id: 'TX-94762', client: 'Rafael Mendes', category: 'Transferência · atípica', amount: 2150, score: 0.78, level: 'Atenção', time: 'Hoje, 09:18' },
  { id: 'TX-94604', client: 'Ana Beatriz Lima', category: 'Cartão · fora do padrão', amount: 890, score: 0.64, level: 'Atenção', time: 'Ontem, 18:31' },
];

const demoOpportunities = [
  { client: 'Camila Oliveira', reason: 'Crescimento recorrente das entradas', priority: 'Alta', evidence: 'Entradas +24% no período' },
  { client: 'Lucas Ferreira', reason: 'Potencial de centralização bancária', priority: 'Média', evidence: 'Recursos em 3 instituições' },
  { client: 'Isabela Santos', reason: 'Formação de reservas financeiras', priority: 'Média', evidence: 'Superávit recorrente' },
];

const demoForecast = [
  { month: 'Jan', actual: 52, predicted: 57 }, { month: 'Fev', actual: 58, predicted: 61 },
  { month: 'Mar', actual: 54, predicted: 63 }, { month: 'Abr', actual: 65, predicted: 68 },
  { month: 'Mai', actual: 69, predicted: 70 }, { month: 'Jun', actual: 66, predicted: 75 },
];

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    chart: <><path d="M4 19V5" /><path d="M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /><path d="M16 6h4v4" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
    trend: <><path d="M3 17 9 11l4 4 8-9" /><path d="M15 6h6v6" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z" /><path d="m19 14 1 2.5 2 1-2 1L19 21l-1-2.5-2-1 2-1 1-2.5Z" /></>,
    chat: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></>,
    refresh: <><path d="M20 7v5h-5" /><path d="M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.5-2L20 12M4 12l2.9 5a7 7 0 0 0 11.5-2" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 15h2" /><path d="M6 5V3h12v2" /></>,
    card: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    warning: <><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    filter: <><path d="M4 7h16M7 12h10m-7 5h4" /><circle cx="8" cy="7" r="1" fill="currentColor" /><circle cx="15" cy="12" r="1" fill="currentColor" /></>,
    bank: <><path d="m3 10 9-7 9 7M5 10v9m5-9v9m4-9v9m5-9v9M3 21h18M2 10h20" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5m5 5H9" /></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? 'brand-compact' : ''}`}>
    <div><div className="brand-name">Sôreon<SoreonSymbol /></div>{!compact && <div className="brand-caption">Inteligência bancária</div>}</div>
  </div>;
}

function SoreonSymbol() {
  return <svg className="soreon-symbol" viewBox="0 0 38 26" role="img" aria-label="Símbolo Sôreon">
    <defs><linearGradient id="soreon-mark-top" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#65bfc2" /><stop offset="1" stopColor="#d4e363" /></linearGradient><linearGradient id="soreon-mark-bottom" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d4e363" /><stop offset="1" stopColor="#ffe52d" /></linearGradient></defs>
    <path d="M5 2h28l-7 8H0z" fill="url(#soreon-mark-top)" /><path d="M10 14h28l-7 10H3z" fill="url(#soreon-mark-bottom)" />
  </svg>;
}

function PagBankSymbol({ size = 30 }: { size?: number }) {
  return <svg className="pagbank-logo-symbol" width={size} height={size} viewBox="0 0 36 36" role="img" aria-label="PagBank">
    <circle cx="18" cy="18" r="15.2" fill="#111817" stroke="#f3f3e9" strokeWidth="1.5" />
    <circle cx="15" cy="18" r="10.5" fill="#64c3c2" stroke="#101615" strokeWidth="1.2" />
    <circle cx="21" cy="20" r="8.2" fill="#ffe52d" stroke="#101615" strokeWidth="1.2" />
    <circle cx="18" cy="15" r="6.2" fill="#c5dc63" stroke="#101615" strokeWidth="1.1" />
  </svg>;
}

function PagBankLogo({ compact = false }: { compact?: boolean }) {
  return <span className={`pagbank-logo ${compact ? 'pagbank-logo-compact' : ''}`}><PagBankSymbol size={compact ? 22 : 32} /><span>PagBank</span></span>;
}

function money(value?: number | null, short = false) {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  if (short && Math.abs(value) >= 1_000_000) return `R$ ${(value / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`;
  if (short && Math.abs(value) >= 10_000) return `R$ ${(value / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`;
  return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function percent(value?: number | null) {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  return `${Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
}

function dateLabel(value: string) {
  if (!value) return '—';
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR');
}

function StatusPill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'good' | 'warning' | 'danger' }) {
  return <span className={`pill pill-${tone}`}><i />{children}</span>;
}

function PageHeading({ eyebrow, title, description, right }: { eyebrow: string; title: string; description: string; right?: ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{right && <div className="heading-actions">{right}</div>}</div>;
}

function Panel({ title, subtitle, action, children, className = '' }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}><div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>{children}</section>;
}

function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon"><Icon name="chart" size={21} /></div><strong>{title}</strong><p>{detail}</p>{action}</div>;
}

function ApiNotice({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'info' }) {
  return <div className={`notice notice-${tone}`}><Icon name={tone === 'error' ? 'warning' : 'check'} size={17} /><span>{children}</span></div>;
}

function Login({ onEnter }: { onEnter: () => void }) {
  return <main className="login-screen">
    <div className="login-backdrop" />
    <div className="login-brand"><Brand /></div>
    <div className="login-layout">
      <div className="login-copy"><div className="eyebrow">DECISION INTELLIGENCE</div><h1>O valor de<br />compreender.<br /><span>O poder de decidir.</span></h1><p>Uma nova perspectiva sobre inteligência<br />financeira, riscos e oportunidades.</p><PagBankLogo /></div>
      <div className="login-card"><Brand compact /><div className="login-card-copy"><h2>Bem-vinda à Sôreon</h2><p>Explore os dados e descubra novas perspectivas.</p></div>
        <div className="demo-login-note"><span className="demo-dot" /> Ambiente de demonstração</div>
        <button className="button button-primary button-full" onClick={onEnter}>Entrar no ambiente demonstrativo <Icon name="arrow" size={16} /></button>
        <div className="login-legal">Acesso para uso acadêmico. Esta demonstração não realiza autenticação.</div>
      </div>
    </div>
    <div className="login-footer">© 2026 Sôreon · Inteligência para compreender. Sabedoria para decidir.</div>
  </main>;
}

function App() {
  const [entered, setEntered] = useState(false);
  const [screen, setScreen] = useState<Tela>('dashboard');
  const [chatClient, setChatClient] = useState<Cliente | null>(null);
  const [selectedClient, setSelectedClient] = useState<Cliente | null>(null);
  const [referenceDate, setReferenceDate] = useState(localDateToday());
  const [period, setPeriod] = useState<Periodo>(30);
  const [origin, setOrigin] = useState<OrigemDados>('PAGBANK');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const handleNavigate = (event: Event) => {
      const next = (event as CustomEvent<Tela>).detail;
      if (nav.some((item) => item.id === next)) setScreen(next);
    };
    window.addEventListener('soreon:navigate', handleNavigate);
    return () => window.removeEventListener('soreon:navigate', handleNavigate);
  }, []);

  if (!entered) return <Login onEnter={() => setEntered(true)} />;

  const title = nav.find((item) => item.id === screen)?.label || 'Visão geral';
  const openChat = (client: Cliente | null = null) => {
    setChatClient(client);
    setScreen('euboulia');
  };

  const goToClient = (client: Cliente) => { setSelectedClient(client); setScreen('inteligencia'); };

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="sidebar-top"><Brand /></div>
      <nav className="side-nav" aria-label="Navegação principal">
        {['PLATAFORMA', 'RELACIONAMENTO', 'INTELIGÊNCIA'].map((group) => <div className="nav-group" key={group}><div className="nav-label">{group}</div>{nav.filter((item) => item.group === group).map((item) => <button key={item.id} className={`nav-item ${screen === item.id ? 'active' : ''}`} onClick={() => item.id === 'euboulia' ? openChat() : setScreen(item.id)}><Icon name={item.icon} /><span>{item.label}</span>{item.id === 'riscos' && <span className="nav-count">24</span>}</button>)}</div>)}
      </nav>
      <div className="sidebar-bottom"><div className="side-help">
        <div className="help-glow"><Icon name="spark" size={18} />
        </div>
        <div><b>Decisões melhores</b>
          <p>começam com uma visão mais clara.</p>
        </div>
        <button onClick={() => openChat()} aria-label="Abrir Euboulia"><Icon name="arrow" size={15} /></button>
      </div>

        {/* <div className="profile-row">
          <div className="profile-avatar">IS</div>
          <div className="profile-copy"><b>Isabela Silva</b><small>Analista de negócios</small></div><button className="icon-button profile-logout" onClick={() => setEntered(false)} aria-label="Sair da demonstração"><Icon name="logout" size={16} /></button></div> */}
      </div>
<div className="panel-divider" />
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginTop: '16px',
          fontFamily: 'sans-serif', // ou a fonte principal do seu app
        }}
      >
        <span
          style={{
            color: '#8e8e93', // tom cinza suave da foto
            fontSize: '14px',
            marginBottom: '8px'
          }}
        >
          Uma tecnologia
        </span>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            color: '#ffffff'
          }}
        >
          <PagBankSymbol size={24} />
          <b style={{ fontStyle: 'italic', fontSize: '16px', fontWeight: 'bold' }}>
            PagBank
          </b>
        </div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><b>/</b><strong>{title}</strong></div><div className="topbar-actions"><span /><button className="icon-button top-icon" aria-label="Notificações"><Icon name="bell" /><i /></button><div className="top-divider" /><div className="top-user"><div className="profile-avatar mini">IS</div><span>Isabela Silva</span></div></div></header>
      <div className="content-area">
        {screen === 'dashboard' && <Dashboard date={referenceDate} setDate={setReferenceDate} period={period} setPeriod={setPeriod} origin={origin} setOrigin={setOrigin} refreshKey={refreshKey} onRefresh={() => setRefreshKey((value) => value + 1)} onClient={goToClient} />}
        {screen === 'analises' && <Analises date={referenceDate} setDate={setReferenceDate} period={period} setPeriod={setPeriod} origin={origin} setOrigin={setOrigin} onClient={goToClient} />}
        {screen === 'clientes' && <Clientes onClient={goToClient} />}
        {screen === 'inteligencia' && <Inteligencia cliente={selectedClient} onSelect={setSelectedClient} onBack={() => setScreen('clientes')} onChat={openChat} date={referenceDate} period={period} origin={origin} />}
        {screen === 'riscos' && <Riscos />}
        {screen === 'previsoes' && <Previsoes />}
        {screen === 'oportunidades' && <Oportunidades onClient={() => setScreen('clientes')} />}
        {screen === 'euboulia' && <Euboulia key={chatClient?.id ?? 'carteira'} cliente={chatClient} date={referenceDate} period={period} origin={origin} onBack={() => setScreen('inteligencia')} />}
      </div>
      <footer className="app-footer"><span>© 2026 Sôreon · Protótipo acadêmico</span><span>Inteligência para compreender. Sabedoria para decidir.</span></footer>
    </main>
  </div>;
}

function Filters({ date, setDate, period, setPeriod, origin, setOrigin }: { date: string; setDate: (value: string) => void; period: Periodo; setPeriod: (value: Periodo) => void; origin: OrigemDados; setOrigin: (value: OrigemDados) => void }) {
  return <div className="filters"><label className="filter-control"><Icon name="clock" size={15} /><span>Referência</span><input aria-label="Data de referência" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><label className="filter-control"><Icon name="filter" size={15} /><span>Período</span><select value={period} onChange={(event) => setPeriod(Number(event.target.value) as Periodo)}><option value={30}>30 dias</option><option value={90}>90 dias</option><option value={180}>180 dias</option></select></label><label className="filter-control"><Icon name="bank" size={15} /><span>Origem</span><select value={origin} onChange={(event) => setOrigin(event.target.value as OrigemDados)}><option value="PAGBANK">PagBank</option><option value="CONSOLIDADA">Consolidada</option></select></label></div>;
}

function useWallet(date: string, period: Periodo, origin: OrigemDados, active: boolean, refreshKey = 0) {
  const [data, setData] = useState<Indicadores | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!active) return;
    let alive = true;
    setLoading(true); setError('');
    api.carteira(date, period, origin).then((result) => { if (alive) setData(result); }).catch((reason: Error) => { if (alive) { setData(null); setError(reason.message); } }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [active, date, period, origin, refreshKey]);
  return { data, error, loading, reload: () => { } };
}

function MetricCard({ label, value, change, icon, accent = 'mint', footnote }: { label: string; value: string; change?: string; icon: IconName; accent?: 'mint' | 'lime' | 'yellow' | 'blue'; footnote?: string }) {
  return <div className={`metric-card metric-${accent}`}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon name={icon} size={17} /></span></div><div className="metric-value">{value}</div><div className="metric-foot">{change ? <span className="metric-change"><Icon name="trend" size={13} />{change}</span> : <span className="metric-muted">{footnote || 'Período selecionado'}</span>}{footnote && change && <span className="metric-muted">{footnote}</span>}</div></div>;
}

function MiniBarChart() {
  const bars = [42, 55, 49, 70, 62, 82, 73, 88, 66, 76, 86, 69];
  return <div className="bar-chart"><div className="chart-y"><span>R$ 1,5 mi</span><span>R$ 1,0 mi</span><span>R$ 500 mil</span><span>R$ 0</span></div><div className="chart-plot"><div className="chart-grid"><i /><i /><i /><i /></div><div className="bar-columns">{bars.map((bar, index) => <div className="bar-group" key={index}><div className="bar-pair"><span className="bar bar-in" style={{ height: `${bar}%` }} /><span className="bar bar-out" style={{ height: `${Math.max(22, bar - 15 + (index % 3) * 8)}%` }} /></div><small>{['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][index]}</small></div>)}</div></div><div className="chart-legend"><span><i className="legend-in" /> Entradas</span><span><i className="legend-out" /> Saídas</span></div></div>;
}

function HorizontalBreakdown({ values, emptyLabel = 'Sem distribuição disponível' }: { values?: Record<string, number> | null; emptyLabel?: string }) {
  const items = Object.entries(values || {}).filter(([, value]) => Number.isFinite(Number(value))).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const palette = ['#65bfc2', '#d4e363', '#ffe52d', '#a3a7a1', '#548b8c', '#8d9b45'];
  if (!items.length) return <div className="breakdown-empty">{emptyLabel}</div>;
  const max = Math.max(...items.map(([, value]) => Math.abs(value)), 1);
  return <div className="breakdown-list">{items.map(([label, value], index) => <div className="breakdown-row" key={label}><div className="breakdown-label"><span>{label}</span><b>{percent(value)}</b></div><div className="breakdown-track"><i style={{ width: `${Math.min(100, Math.abs(value) / max * 100)}%`, background: palette[index % palette.length] }} /></div></div>)}</div>;
}

function SetupCard({ date, period, onDone }: { date: string; period: Periodo; onDone: () => void }) {
  const [busy, setBusy] = useState<'import' | 'process' | ''>('');
  const [message, setMessage] = useState('');
  const run = async (kind: 'import' | 'process') => {
    setBusy(kind); setMessage('');
    try {
      if (kind === 'import') {
        const result = await api.importar();
        setMessage(`Importação concluída. ${result.registrosProcessados.toLocaleString('pt-BR')} registros processados.`);
      } else {
        const result = await api.processar(date, period);
        setMessage(`Análises atualizadas para ${result.clientesProcessados} clientes.`);
        onDone();
      }
    } catch (reason) { setMessage((reason as Error).message); }
    finally { setBusy(''); }
  };
  return <div className="setup-card"><div className="setup-symbol"><Icon name="refresh" size={19} /></div><div className="setup-copy"><strong>Prepare a visão da carteira</strong>{message && <div className="setup-message">{message}</div>}</div><div className="setup-actions"><button className="button button-secondary" disabled={!!busy} onClick={() => run('import')}>{busy === 'import' ? 'Preparando…' : 'Carregar dados'}</button><button className="button button-primary" disabled={!!busy} onClick={() => run('process')}>{busy === 'process' ? 'Calculando…' : 'Recalcular indicadores'}</button></div></div>;
}

function Dashboard({ date, setDate, period, setPeriod, origin, setOrigin, refreshKey, onRefresh, onClient }: { date: string; setDate: (value: string) => void; period: Periodo; setPeriod: (value: Periodo) => void; origin: OrigemDados; setOrigin: (value: OrigemDados) => void; refreshKey: number; onRefresh: () => void; onClient: (client: Cliente) => void }) {
  const { data, error, loading } = useWallet(date, period, origin, true, refreshKey);
  const [clients, setClients] = useState<Cliente[]>([]);
  const [clientError, setClientError] = useState('');
  const [clientBusy, setClientBusy] = useState(false);
  useEffect(() => { api.clientes().then(setClients).catch((reason: Error) => setClientError(reason.message)); }, [refreshKey]);
  const importClients = async () => { setClientBusy(true); setClientError(''); try { await api.importar(); const result = await api.clientes(); setClients(result); } catch (reason) { setClientError((reason as Error).message); } finally { setClientBusy(false); } };
  return <>
    <PageHeading eyebrow="VISÃO ESTRATÉGICA" title="Bom dia, Isabela" description="Uma visão integrada para compreender a carteira e decidir com confiança." right={<><button className="button button-secondary" onClick={onRefresh}><Icon name="refresh" size={15} /> Atualizar</button><button className="button button-primary" onClick={() => window.print()}><Icon name="download" size={15} /> Exportar visão</button></>} />
    <div className="dashboard-toolbar"><div className="view-context"><span className="live-mark" /><span>Visão da carteira</span><b>·</b><span>{origin === 'CONSOLIDADA' ? 'PagBank + Open Finance' : 'PagBank'}</span><b>·</b><span>{period} dias até {dateLabel(date)}</span></div><Filters {...{ date, setDate, period, setPeriod, origin, setOrigin }} /></div>
    <div className="hero-banner"><div className="hero-orb orb-one" /><div className="hero-orb orb-two" /><div className="hero-copy"><div className="hero-kicker"><span /> DECISION INTELLIGENCE</div><h2>Decisões melhores começam<br />com uma visão mais clara.</h2><p>Dados financeiros, sinais analíticos e contexto para apoiar quem decide.</p><button className="hero-action" onClick={() => document.getElementById('wallet-overview')?.scrollIntoView({ behavior: 'smooth' })}>Explorar indicadores <Icon name="arrow" size={15} /></button></div><div className="hero-art"><div className="hero-ring ring-one" /><div className="hero-ring ring-two" /><div className="hero-signal"><Icon name="trend" size={31} /></div><span className="hero-node node-a" /><span className="hero-node node-b" /><span className="hero-node node-c" /></div><div className="hero-footnote"><span /> Indicadores apoiam a análise profissional</div></div>
    {error && <ApiNotice>{error}</ApiNotice>}
    {error && <SetupCard date={date} period={period} onDone={onRefresh} />}
    {clientError && <ApiNotice>{clientError}<button className="text-button" onClick={importClients} disabled={clientBusy}>{clientBusy ? 'Importando…' : 'Importar base'}</button></ApiNotice>}
    <div id="wallet-overview" className="section-title-row"><div><div className="eyebrow">RESUMO DA CARTEIRA</div><h2>Indicadores financeiros</h2></div><StatusPill tone={data ? 'good' : 'neutral'}>{loading ? 'Atualizando' : data ? `Processado em ${data.dataProcessamento ? new Date(data.dataProcessamento).toLocaleString('pt-BR') : dateLabel(data.dataReferencia)}` : 'Aguardando processamento'}</StatusPill></div>
    <div className="metric-grid">
      <MetricCard label="Entradas no período" value={money(data?.entradas, true)} icon="arrow" accent="mint" footnote={data ? `Variação ${percent(data.variacaoEntradas)}` : undefined} />
      <MetricCard label="Saídas no período" value={money(data?.saidas, true)} icon="card" accent="lime" footnote={data ? `Variação ${percent(data.variacaoSaidas)}` : undefined} />
      <MetricCard label="Resultado financeiro" value={money(data?.resultadoFinanceiro, true)} icon="trend" accent="yellow" footnote={data ? `Poupança ${percent(data.capacidadePoupanca)}` : undefined} />
      <MetricCard label="Clientes processados" value={data?.clientesProcessados?.toLocaleString('pt-BR') || '—'} icon="users" accent="blue" footnote={clients.length ? `${clients.length.toLocaleString('pt-BR')} clientes na base` : undefined} />
    </div>
    <div className="dashboard-grid-main">
      <Panel title="Movimentação financeira" subtitle="Entradas e saídas ao longo do tempo" className="movement-panel"><MiniBarChart /></Panel>
      <Panel title="Composição das despesas" subtitle="Participação por categoria" action={<span className="panel-period">{period} dias</span>}><HorizontalBreakdown values={data?.distribuicaoDespesas} /><div className="panel-divider" /><div className="panel-total"><span>Total de saídas</span><b>{money(data?.saidas, true)}</b></div></Panel>
    </div>
    <div className="dashboard-grid-bottom">
      <Panel title="Recursos por instituição" subtitle="Distribuição do saldo consolidado"><div className="resources-card"><div className="donut-wrap"><div className="donut"><div className="donut-center"><b>{data?.clientesProcessados ?? '—'}</b><small>clientes</small></div></div></div><div className="resource-breakdown"><HorizontalBreakdown values={data?.distribuicaoRecursosInstituicao} emptyLabel="Aguardando dados da carteira" /><div className="resource-caption">A consolidação depende do consentimento Open Finance.</div></div></div></Panel>
      <Panel title="Sinais que pedem atenção" action={<button className="text-button" onClick={() => window.dispatchEvent(new CustomEvent('soreon:navigate', { detail: 'riscos' }))}>Ver todos <Icon name="arrow" size={13} /></button>}><div className="risk-summary"><div className="risk-summary-number"><strong>24</strong><span>transações<br />para análise</span></div><div className="risk-summary-meter"><div className="meter-line"><span style={{ width: '68%' }} /></div><div className="meter-caption"><span>Prioridade alta</span><b>9</b></div><div className="meter-line"><span className="meter-lime" style={{ width: '42%' }} /></div><div className="meter-caption"><span>Em observação</span><b>15</b></div></div></div></Panel>
    </div>
    <div className="dashboard-grid-bottom last-grid">
      <Panel title="Clientes em destaque" action={<button className="text-button" onClick={() => window.dispatchEvent(new CustomEvent('soreon:navigate', { detail: 'clientes' }))}>Ver clientes <Icon name="arrow" size={13} /></button>}>
        {clients.length ? <div className="featured-clients">{clients.slice(0, 3).map((client, index) => <button className="featured-client" key={client.id} onClick={() => onClient(client)}><span className={`client-avatar avatar-${index}`}>{initials(client.nome)}</span><span className="featured-client-copy"><b>{client.nome}</b><small>{client.idade} anos · {client.openFinance ? 'Open Finance ativo' : 'PagBank'}</small></span><Icon name="arrow" size={15} /></button>)}</div> : <EmptyState title="Clientes da carteira" detail="Nenhum cliente disponível." />}</Panel>
      <Panel title="Oportunidades identificadas" subtitle="Potenciais necessidades para investigação" action={<button className="text-button" onClick={() => window.dispatchEvent(new CustomEvent('soreon:navigate', { detail: 'oportunidades' }))}>Explorar <Icon name="arrow" size={13} /></button>}><div className="opportunity-callout"><div className="opportunity-icon"><Icon name="spark" size={20} /></div><div><strong>68 potenciais oportunidades</strong><p>Identificadas com base em evidências financeiras.</p></div></div><div className="opportunity-footer">Prioridade preventiva e comercial são analisadas separadamente.</div></Panel>
    </div>
  </>;
}

function initials(name: string) { return name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase(); }

function Analises({ date, setDate, period, setPeriod, origin, setOrigin, onClient }: { date: string; setDate: (value: string) => void; period: Periodo; setPeriod: (value: Periodo) => void; origin: OrigemDados; setOrigin: (value: OrigemDados) => void; onClient: (client: Cliente) => void }) {
  const { data, error, loading } = useWallet(date, period, origin, true);
  const [clients, setClients] = useState<Cliente[]>([]);
  const [transactions, setTransactions] = useState<Transacao[]>([]);
  const [clientError, setClientError] = useState('');
  const [selected, setSelected] = useState<number | 'all'>('all');
  useEffect(() => { api.clientes().then(setClients).catch((reason: Error) => setClientError(reason.message)); }, []);
  useEffect(() => {
    if (selected === 'all') { setTransactions([]); return; }
    api.transacoes(selected, `${date.slice(0, 7)}-01`, date).then(setTransactions).catch(() => setTransactions([]));
  }, [selected, date]);
  return <>
    <PageHeading eyebrow="NOELUMEN · ANÁLISE DESCRITIVA" title="Análises financeiras" description="Receitas, despesas, saldos e padrões da carteira em um só lugar." right={<button className="button button-secondary" onClick={() => window.print()}><Icon name="download" size={15} /> Exportar</button>} />
    <div className="dashboard-toolbar"><div className="view-context"><span className="live-mark" /><span>Resultados analíticos</span></div><Filters {...{ date, setDate, period, setPeriod, origin, setOrigin }} /></div>
    {error && <ApiNotice>{error}</ApiNotice>}
    <div className="analysis-total-cards"><div className="analysis-total total-in"><span>Entradas totais</span><strong>{money(data?.entradas, true)}</strong><small>Receitas efetivas · {period} dias</small></div><div className="analysis-total total-out"><span>Saídas totais</span><strong>{money(data?.saidas, true)}</strong><small>Despesas efetivas · {period} dias</small></div><div className="analysis-total total-result"><span>Resultado financeiro</span><strong>{money(data?.resultadoFinanceiro, true)}</strong><small>Entradas menos saídas</small></div><div className="analysis-total total-balance"><span>Saldo consolidado</span><strong>{money(data?.saldoConsolidado, true)}</strong><small>Na data de referência</small></div></div>
    {loading && <div className="loading-line">Consultando resultados processados…</div>}
    <div className="dashboard-grid-main analysis-main-grid"><Panel title="Movimentação financeira" subtitle="Entradas e saídas por mês"><MiniBarChart /></Panel><Panel title="Distribuição das despesas" subtitle="Participação percentual por categoria" action={<span className="panel-period">{period} dias</span>}><HorizontalBreakdown values={data?.distribuicaoDespesas} /><div className="panel-divider" /><div className="panel-total"><span>Comprometimento das entradas</span><b>{percent(data?.comprometimentoEntradas)}</b></div><div className="panel-total"><span>Capacidade de poupança</span><b>{percent(data?.capacidadePoupanca)}</b></div></Panel></div>
    <Panel title="Movimentações recentes" subtitle="Histórico transacional do cliente selecionado" action={<label className="select-inline"><Icon name="user" size={14} /><select value={selected} onChange={(event) => setSelected(event.target.value === 'all' ? 'all' : Number(event.target.value))}><option value="all">Selecione um cliente</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.nome}</option>)}</select></label>}>
      {clientError && <ApiNotice>{clientError}</ApiNotice>}
      {selected === 'all' ? <EmptyState title="Selecione um cliente" detail="O histórico é consultado por cliente para manter o recorte e a origem dos dados claros." /> : <TransactionsTable transactions={transactions} onClient={() => { const client = clients.find((item) => item.id === selected); if (client) onClient(client); }} />}
    </Panel>
  </>;
}

function TransactionsTable({ transactions, onClient }: { transactions: Transacao[]; onClient?: () => void }) {
  if (!transactions.length) return <EmptyState title="Nenhuma transação encontrada" detail="Não há movimentações para o período selecionado ou o cliente não possui transações carregadas." action={onClient && <button className="text-button" onClick={onClient}>Abrir inteligência do cliente <Icon name="arrow" size={13} /></button>} />;
  return <div className="table-scroll"><table><thead><tr><th>Data</th><th>Movimentação</th><th>Categoria</th><th>Instituição</th><th className="align-right">Valor</th><th>Status</th></tr></thead><tbody>{transactions.slice(0, 12).map((transaction) => <tr key={transaction.id}><td>{new Date(transaction.dataHora).toLocaleDateString('pt-BR')}</td><td><span className="table-main">{transaction.tipoTransacao || 'Transação'}</span><small className="table-secondary">{transaction.modalidade || '—'}</small></td><td>{transaction.categoria || 'Não informada'}</td><td>{transaction.instituicaoOrigem || '—'}</td><td className={`align-right ${transaction.direcao === 'ENTRADA' ? 'amount-positive' : ''}`}>{transaction.direcao === 'ENTRADA' ? '+' : '−'} {money(transaction.valor)}</td><td><StatusPill tone={transaction.transferenciaMesmoTitular ? 'neutral' : 'good'}>{transaction.transferenciaMesmoTitular ? 'Entre contas' : 'Registrada'}</StatusPill></td></tr>)}</tbody></table></div>;
}

function Clientes({ onClient }: { onClient: (client: Cliente) => void }) {
  const [clients, setClients] = useState<Cliente[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openFinance, setOpenFinance] = useState<'all' | 'yes' | 'no'>('all');
  useEffect(() => { api.clientes().then(setClients).catch((reason: Error) => setError(reason.message)).finally(() => setLoading(false)); }, []);
  const filtered = useMemo(() => clients.filter((client) => {
    const matches = `${client.nome} ${client.idCliente}`.toLowerCase().includes(query.toLowerCase());
    return matches && (openFinance === 'all' || client.openFinance === (openFinance === 'yes'));
  }), [clients, query, openFinance]);
  return <>
    <PageHeading eyebrow="LOGISMOS · BASE DE CLIENTES" title="Clientes" description="Pesquise perfis bancários e abra uma visão individual da carteira." right={<div className="page-stat"><strong>{clients.length || '—'}</strong><span>clientes na base</span></div>} />
    <div className="clients-summary"><div><span className="summary-dot dot-mint" /><div><strong>{clients.filter((item) => item.openFinance).length || '—'}</strong><small>Open Finance ativo</small></div></div><div><span className="summary-dot dot-lime" /><div><strong>{clients.filter((item) => item.possuiInvestimentos).length || '—'}</strong><small>Possuem investimentos</small></div></div><div><span className="summary-dot dot-yellow" /><div><strong>{clients.length || '—'}</strong><small>Clientes carregados</small></div></div></div>
    <Panel title="Carteira de clientes" action={<span className="panel-period"><Icon name="users" size={13} /> {filtered.length} resultados</span>}>
      <div className="list-toolbar"><label className="search-box"><Icon name="search" size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nome ou identificador" /></label><label className="filter-control compact-filter"><Icon name="filter" size={15} /><select value={openFinance} onChange={(event) => setOpenFinance(event.target.value as typeof openFinance)}><option value="all">Todos os consentimentos</option><option value="yes">Open Finance ativo</option><option value="no">Sem Open Finance</option></select></label></div>
      {loading && <div className="loading-line">Carregando clientes…</div>}{error && <ApiNotice>{error}</ApiNotice>}
      {!loading && !error && filtered.length === 0 ? <EmptyState title="Nenhum cliente encontrado" detail="Ajuste a pesquisa ou os filtros para tentar novamente." /> : <div className="table-scroll"><table><thead><tr><th>Cliente</th><th>Identificador</th><th>Perfil</th><th>Open Finance</th><th>Investimentos</th><th /></tr></thead><tbody>{filtered.map((client, index) => <tr className="clickable-row" key={client.id} onClick={() => onClient(client)}><td><span className={`client-avatar small avatar-${index % 4}`}>{initials(client.nome)}</span><span className="table-main">{client.nome}</span></td><td>#{client.idCliente}</td><td>{client.idade} anos</td><td><StatusPill tone={client.openFinance ? 'good' : 'neutral'}>{client.openFinance ? 'Consentido' : 'Não consentido'}</StatusPill></td><td>{client.possuiInvestimentos ? 'Sim' : 'Não'}</td><td><button className="row-open" aria-label={`Abrir ${client.nome}`}><Icon name="arrow" size={15} /></button></td></tr>)}</tbody></table></div>}
    </Panel>
  </>;
}

function Inteligencia({ cliente, onSelect, onBack, onChat, date, period, origin }: { cliente: Cliente | null; onSelect: (client: Cliente) => void; onBack: () => void; onChat: (client: Cliente) => void; date: string; period: Periodo; origin: OrigemDados }) {
  const [clients, setClients] = useState<Cliente[]>([]);
  const [accounts, setAccounts] = useState<Record<string, unknown>[]>([]);
  const [transactions, setTransactions] = useState<Transacao[]>([]);
  const [indicators, setIndicators] = useState<Indicadores | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  useEffect(() => { if (!cliente) api.clientes().then((result) => { setClients(result); if (result[0]) onSelect(result[0]); }).catch((reason: Error) => setError(reason.message)); }, [cliente, onSelect]);
  useEffect(() => {
    if (!cliente) return;
    let alive = true; setLoading(true); setError('');
    Promise.allSettled([api.contas(cliente.id), api.transacoes(cliente.id), api.indicadoresCliente(cliente.id, date, period, origin)]).then((results) => {
      if (!alive) return;
      const [accountResult, transactionResult, indicatorResult] = results;
      setAccounts(accountResult.status === 'fulfilled' ? accountResult.value : []);
      setTransactions(transactionResult.status === 'fulfilled' ? transactionResult.value : []);
      setIndicators(indicatorResult.status === 'fulfilled' ? indicatorResult.value : null);
      const failures = results.filter((result) => result.status === 'rejected');
      if (failures.length) setError((failures[0] as PromiseRejectedResult).reason?.message || 'Algumas informações ainda não estão disponíveis para este cliente.');
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [cliente, date, period, origin]);
  return <>
    <PageHeading eyebrow="CUSTOMER INTELLIGENCE" title="Inteligência do cliente" description="Histórico, consentimento e indicadores em contexto individual." right={<>{cliente && <button className="button button-primary" onClick={() => onChat(cliente)}><Icon name="chat" size={15} /> Conversar com a Euboulia</button>}<button className="button button-secondary" onClick={onBack}><Icon name="users" size={15} /> Lista de clientes</button><label className="select-inline"><Icon name="user" size={14} /><select value={cliente?.id ?? ''} onChange={(event) => { const value = clients.find((item) => item.id === Number(event.target.value)); if (value) onSelect(value); }}><option value="">Selecione um cliente</option>{clients.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}</select></label></>} />
    {!cliente ? <EmptyState title="Selecione um cliente" detail="Escolha um perfil na lista para visualizar os dados individuais." action={<button className="button button-secondary" onClick={onBack}>Abrir clientes</button>} /> : <>
      {error && <ApiNotice>{error}</ApiNotice>}
      <div className="customer-profile"><div className="customer-avatar">{initials(cliente.nome)}</div><div className="customer-main"><div><h2>{cliente.nome}</h2><StatusPill tone={cliente.openFinance ? 'good' : 'neutral'}>{cliente.openFinance ? 'Open Finance consentido' : 'Somente PagBank'}</StatusPill></div><p>Cliente #{cliente.idCliente} <b>·</b> {cliente.idade} anos <b>·</b> {accounts.length || '—'} contas</p></div><div className="customer-investment"><span className="eyebrow">INVESTIMENTOS</span><strong>{cliente.possuiInvestimentos ? 'Possui' : 'Não informado'}</strong><small>Informação cadastral</small></div></div>
      <div className="individual-metrics"><MetricCard label="Entradas" value={money(indicators?.entradas, true)} icon="arrow" accent="mint" /><MetricCard label="Saídas" value={money(indicators?.saidas, true)} icon="card" accent="lime" /><MetricCard label="Resultado" value={money(indicators?.resultadoFinanceiro, true)} icon="trend" accent="yellow" /><MetricCard label="Saldo consolidado" value={money(indicators?.saldoConsolidado, true)} icon="wallet" accent="blue" /></div>
      {loading && <div className="loading-line">Carregando dados do cliente…</div>}
      <div className="dashboard-grid-main"><Panel title="Despesas por categoria" subtitle={`${period} dias · ${origin === 'CONSOLIDADA' ? 'dados consolidados' : 'PagBank'}`}><HorizontalBreakdown values={indicators?.distribuicaoDespesas} /></Panel><Panel title="Contas e instituições"><div className="account-list">{accounts.length ? accounts.slice(0, 5).map((account, index) => <div className="account-row" key={String(account.id ?? index)}><div className="account-logo"><Icon name="bank" size={17} /></div><div><b>{String(account.instituicaoFinanceira ?? account.instituicao ?? 'Instituição financeira')}</b><small>Conta {String(account.numeroConta ?? account.numero ?? '—')}</small></div><StatusPill tone="good">Ativa</StatusPill></div>) : <EmptyState title="Contas indisponíveis" detail="Nenhuma conta associada a este cadastro." />}</div></Panel></div>
      <Panel title="Histórico transacional" subtitle="Movimentações registradas para este cliente"><TransactionsTable transactions={transactions} /></Panel>
      <div className="data-footnote"><span>i</span> Valores indisponíveis são apresentados como “—”. A integração consolidada respeita o consentimento Open Finance do cliente.</div>
    </>}
  </>;
}

function Riscos() {
  const high = demoRisks.filter((item) => item.level === 'Alto').length;
  return <>
    <PageHeading eyebrow="SAGACITAS + IUDICIUM" title="Riscos e fraudes" description="Sinais analíticos para investigação das equipes responsáveis." right={<button className="button button-secondary"><Icon name="filter" size={15} /> Filtros</button>} />
    <div className="metric-grid three-metrics"><MetricCard label="Transações suspeitas" value="24" change="+8,2% vs. período anterior" icon="shield" accent="yellow" /><MetricCard label="Em prioridade alta" value={String(high + 8)} footnote="Revisão prioritária" icon="warning" accent="mint" /><MetricCard label="Risco financeiro" value="Indeterminado" footnote="Critérios em validação" icon="trend" accent="blue" /></div>
    <Panel title="Transações para análise" subtitle="Classificação suspeita é um alerta, não confirmação de fraude.">
      <div className="table-scroll"><table><thead><tr><th>Transação</th><th>Cliente</th><th>Indício</th><th>Horário</th><th className="align-right">Valor</th><th>Score</th><th>Prioridade</th></tr></thead><tbody>{demoRisks.map((risk) => <tr key={risk.id}><td><span className="table-main">{risk.id}</span></td><td>{risk.client}</td><td>{risk.category}</td><td>{risk.time}</td><td className="align-right">{money(risk.amount)}</td><td>{percent(risk.score * 100)}</td><td><StatusPill tone={risk.level === 'Alto' ? 'danger' : 'warning'}>{risk.level}</StatusPill></td></tr>)}</tbody></table></div>
    </Panel>
    <div className="dashboard-grid-main"><Panel title="Sinais de deterioração financeira"><div className="signal-list">{[['Déficit recorrente', 'Entradas menores que saídas em períodos consecutivos', 'Alto'], ['Redução progressiva de saldo', 'Queda observada ao longo do histórico', 'Atenção'], ['Comprometimento elevado', 'Margem disponível abaixo do esperado', 'Atenção']].map(([name, detail, level]) => <div className="signal-row" key={name}><span className="signal-icon"><Icon name="warning" size={16} /></span><div><b>{name}</b><small>{detail}</small></div><StatusPill tone={level === 'Alto' ? 'danger' : 'warning'}>{level}</StatusPill></div>)}</div></Panel><Panel title="Prioridade preventiva" subtitle="Fila independente para análise de risco"><div className="priority-card"><span className="priority-number">12</span><div><b>clientes priorizados</b></div></div><button className="button button-secondary button-full" disabled>Critérios ainda em validação</button></Panel></div>
  </>;
}

function ForecastChart() {
  const pointsActual = demoForecast.map((item, index) => `${32 + index * 61},${156 - item.actual * 1.5}`).join(' ');
  const pointsForecast = demoForecast.map((item, index) => `${32 + index * 61},${156 - item.predicted * 1.5}`).join(' ');
  return <div className="forecast-chart"><div className="forecast-y-axis"><span>R$ 80 mil</span><span>R$ 60 mil</span><span>R$ 40 mil</span><span>R$ 20 mil</span></div><svg viewBox="0 0 390 180" preserveAspectRatio="none" role="img" aria-label="Gráfico de resultados históricos e previstos"><defs><linearGradient id="forecast-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#65bfc2" stopOpacity=".22" /><stop offset="100%" stopColor="#65bfc2" stopOpacity="0" /></linearGradient></defs>{[25, 65, 105, 145].map((y) => <line key={y} x1="25" x2="385" y1={y} y2={y} stroke="#25292a" strokeDasharray="4 5" />)}<polygon points={`32,160 ${pointsActual} 337,160`} fill="url(#forecast-fill)" /><polyline points={pointsActual} fill="none" stroke="#65bfc2" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" /><polyline points={pointsForecast} fill="none" stroke="#d4e363" strokeWidth="3" strokeDasharray="7 6" strokeLinejoin="round" strokeLinecap="round" />{demoForecast.map((item, index) => <g key={item.month}><circle cx={32 + index * 61} cy={156 - item.actual * 1.5} r="3.5" fill="#65bfc2" /><text x={32 + index * 61} y="177" textAnchor="middle" fill="#8d9592" fontSize="10">{item.month}</text></g>)}</svg></div>;
}

function Previsoes() {
  return <>
    <PageHeading eyebrow="SAGACITAS · ANÁLISE PREDITIVA" title="Previsões financeiras" description="Tendências para apoiar a identificação antecipada de necessidades." right={<span className="panel-period"><Icon name="clock" size={14} /> Horizonte de 30 dias</span>} />
    <div className="forecast-highlight"><div><div className="eyebrow">RESULTADO FINANCEIRO ESTIMADO</div><strong>R$ 72.480</strong><span className="forecast-delta"><Icon name="trend" size={14} /> +8,4% vs. período anterior</span></div><div className="forecast-highlight-art"><div className="forecast-art-orbit" /><Icon name="trend" size={32} /></div></div>
    <div className="dashboard-grid-main"><Panel title="Histórico e tendência" subtitle="Os valores futuros aparecem tracejados e em cor distinta do histórico."><ForecastChart /><div className="chart-legend"><span><i className="legend-in" /> Histórico</span><span><i className="legend-lime" /> Previsão</span></div></Panel><Panel title="Leitura do cenário" subtitle="Contexto para apoiar a avaliação profissional"><div className="forecast-notes"><div className="forecast-note"><span className="note-dot mint" /><div><b>Tendência observada</b><p>Evolução recente das entradas e saídas.</p></div></div><div className="forecast-note"><span className="note-dot lime" /><div><b>Horizonte de previsão</b><p>Próximos 30 dias, conforme critério de aceite definido no cookbook.</p></div></div><div className="forecast-note"><span className="note-dot yellow" /><div><b>Uso responsável</b><p>Estimativas não representam garantia de resultado ou recomendação financeira.</p></div></div></div></Panel></div>
  </>;
}

function Oportunidades({ onClient }: { onClient: () => void }) {
  return <>
    <PageHeading eyebrow="KRITERION + IUDICIUM" title="Oportunidades" description="Necessidades e comportamentos que podem orientar uma investigação comercial." right={<button className="button button-secondary" onClick={onClient}><Icon name="users" size={15} /> Consultar clientes</button>} />
    <div className="metric-grid three-metrics"><MetricCard label="Potenciais oportunidades" value="68" footnote="Associadas a evidências" icon="spark" accent="mint" /><MetricCard label="Prioridade comercial" value="21" footnote="Fila independente" icon="trend" accent="lime" /><MetricCard label="Clientes em acompanhamento" value="14" footnote="Necessidade emergente" icon="users" accent="yellow" /></div>
    <Panel title="Oportunidades em destaque" subtitle="Cada item deve ser validado por evidências, período e prioridade.">
      <div className="opportunity-list">{demoOpportunities.map((item, index) => <article className="opportunity-row" key={item.client}><div className={`opportunity-index index-${index}`}>0{index + 1}</div><div className="opportunity-client"><span className={`client-avatar avatar-${index}`}>{initials(item.client)}</span><div><b>{item.client}</b></div></div><div className="opportunity-reason"><b>{item.reason}</b><small>Evidência: {item.evidence}</small></div><StatusPill tone={item.priority === 'Alta' ? 'warning' : 'neutral'}>{item.priority}</StatusPill><button className="row-open" aria-label={`Consultar ${item.client}`} onClick={onClient}><Icon name="arrow" size={15} /></button></article>)}</div>
      <div className="data-footnote"><span>i</span> A identificação de uma oportunidade não autoriza oferta automática de produtos ou concessão de crédito.</div>
    </Panel>
  </>;
}

const clientQuestions = [
  'Quais são as entradas e saídas?',
  'Qual é o resultado financeiro?',
  'Qual é o saldo no recorte selecionado?',
];

function Euboulia({ cliente, date, period, origin, onBack }: {
  cliente: Cliente | null;
  date: string;
  period: Periodo;
  origin: OrigemDados;
  onBack: () => void;
}) {
  const greeting = cliente
    ? `Posso consultar os indicadores demonstrativos de ${cliente.nome}. Escolha uma das perguntas sugeridas.`
    : 'Olá, sou a Euboulia. Abra a ficha de um cliente para consultar seus indicadores demonstrativos.';
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ author: 'assistant' | 'user'; text: string }[]>([]);
  const [sending, setSending] = useState(false);
  const history = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const log = history.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const question = input.trim();
    if (!question || sending) return;

    setMessages((current) => [...current, { author: 'user', text: question }]);
    setInput('');
    setSending(true);
    let answer = greeting;
    if (cliente) {
      const index = clientQuestions.findIndex((suggestion) =>
        suggestion.toLocaleLowerCase('pt-BR') === question.toLocaleLowerCase('pt-BR'),
      );
      if (index === -1) {
        answer = 'Esta demonstração responde às perguntas sugeridas sobre entradas, saídas, resultado financeiro e saldo.';
      } else {
        try {
          const data = await api.indicadoresCliente(cliente.id, date, period, origin);
          const answers = [
            `Entradas: ${money(data.entradas)}. Saídas: ${money(data.saidas)}.`,
            `Resultado financeiro: ${money(data.resultadoFinanceiro)}.`,
            `Saldo: ${money(data.saldoConsolidado)}.`,
          ];
          answer = `${cliente.nome} · ${data.periodoDias} dias · ${data.origemDados === 'CONSOLIDADA' ? 'Dados consolidados' : 'PagBank'}. ${answers[index]}`;
        } catch {
          answer = 'Os indicadores demonstrativos deste cliente estão indisponíveis.';
        }
      }
    }
    setMessages((current) => [...current, { author: 'assistant', text: answer }]);
    setSending(false);
  };

  return <>
    <PageHeading eyebrow="EUBOULIA · COPILOTO ANALÍTICO" title="Converse com seus dados"
      description="Consulte indicadores da base demonstrativa."
      right={cliente && <button className="button button-secondary" onClick={onBack}>Voltar à ficha</button>} />

    <section className="chat-panel">
      <div className="chat-top">
        <div className="chat-assistant-mark"><Icon name="spark" size={20} /></div>
        <div><b>Euboulia</b><small>{cliente ? `${cliente.nome} · Cliente #${cliente.idCliente}` : 'Consulta geral'}</small></div>
        <button className="text-button" disabled={sending} onClick={() => { setMessages([]); setInput(''); }}>Nova conversa</button>
      </div>
      <div className="chat-messages" ref={history} role="log" aria-label="Histórico da conversa">
        {[{ author: 'assistant', text: greeting }, ...messages].map((message, index) =>
          <div className={`chat-message message-${message.author}`} key={index}>
            <div className="chat-message-avatar">{message.author === 'assistant' ? <Icon name="spark" size={15} /> : 'IS'}</div>
            <div className="chat-bubble">
              <div className="chat-author">{message.author === 'assistant' ? 'Euboulia' : 'Você'}</div>
              <p>{message.text}</p>
            </div>
          </div>,
        )}
      </div>
      {cliente && <div className="chat-suggestions">
        <span>Perguntas sugeridas</span>
        {clientQuestions.map((suggestion) =>
          <button key={suggestion} disabled={sending} onClick={() => setInput(suggestion)}>{suggestion}</button>,
        )}
      </div>}
      <form className="chat-input-row" onSubmit={send}>
        <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Escreva sua pergunta…" aria-label="Mensagem para a Euboulia" />
        <button className="button button-primary" type="submit" disabled={sending || !input.trim()}><Icon name="send" size={15} /> Enviar</button>
      </form>
      <div className="chat-disclaimer">Respostas simuladas com dados estáticos.</div>
    </section>
  </>;
}

export default App;
