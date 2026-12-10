import type { ReactNode } from 'react';
import { api, inicioDoPeriodo, type Cliente, type OrigemDados } from './api';
import {
  strategicApi, type CategoriaRisco, type Oportunidade,
  type Priorizacao, type StatusCriterio, type StatusResultado, type TipoOportunidade,
} from './strategicApi';
import { ApiNotice, EmptyState, Icon, MetricCard, PageHeading, Panel, StatusPill, money, percent } from './ui';
import { useQuery, type QueryResult } from './useQuery';

const riskLabels: Record<CategoriaRisco, string> = {
  ALTO: 'Alto', MODERADO: 'Moderado', BAIXO: 'Baixo', INDETERMINADO: 'Indeterminado',
};

const opportunityLabels: Record<TipoOportunidade, string> = {
  ORGANIZACAO_FINANCEIRA: 'Organização financeira',
  CENTRALIZACAO_BANCARIA: 'Centralização bancária',
  CRESCIMENTO_CAPACIDADE_FINANCEIRA: 'Crescimento da capacidade financeira',
  FORMACAO_RESERVAS: 'Formação de reservas',
  ACOMPANHAMENTO_PREVENTIVO: 'Acompanhamento preventivo',
};

const resultLabels: Record<StatusResultado, string> = {
  PROCESSADO: 'Processado', DADOS_INSUFICIENTES: 'Dados insuficientes', NAO_AVALIADO: 'Não avaliado', FALHA: 'Falha no processamento',
};

const criterionLabels: Record<StatusCriterio, string> = {
  CONFIRMADO: 'Confirmado', NAO_CONFIRMADO: 'Não confirmado', INDETERMINADO: 'Indeterminado',
};

const numbers = new Intl.NumberFormat('pt-BR');

export function dateLabel(date: string | null | undefined) {
  if (!date) return '—';
  return date.slice(0, 10).split('-').reverse().join('/');
}

export function originLabel(origin: OrigemDados) {
  return origin === 'PAGBANK' ? 'PagBank' : 'Consolidada';
}

export function formatCount(value?: number | null) {
  return value == null ? '—' : numbers.format(value);
}

export function ResultStatus({ status }: { status: StatusResultado }) {
  return <StatusPill tone={status === 'PROCESSADO' ? 'good' : status === 'FALHA' ? 'danger' : 'warning'}>
    {resultLabels[status]}
  </StatusPill>;
}

export function DataState({ query, empty, children }: { query: QueryResult<unknown>; empty: string; children: ReactNode }) {
  if (query.loading) return <div className="loading-line" role="status">Consultando a API…</div>;
  if (query.error && !query.notFound) return <div className="integration-query-error">
    <ApiNotice>{query.error}</ApiNotice>
    <button className="text-button" type="button" onClick={query.reload}>Tentar novamente</button>
  </div>;
  if (query.data == null) return <div className="breakdown-empty">{empty}</div>;
  return children;
}

export function HorizontalBreakdown({ values, unit = 'percent', emptyLabel = 'Sem distribuição disponível' }: {
  values?: Record<string, number> | null;
  unit?: 'percent' | 'count';
  emptyLabel?: string;
}) {
  const items = Object.entries(values ?? {}).filter(([, value]) => Number.isFinite(value)).sort((a, b) => b[1] - a[1]);
  if (items.length === 0) return <div className="breakdown-empty">{emptyLabel}</div>;
  const maximum = unit === 'percent' ? 100 : Math.max(1, ...items.map(([, value]) => value));
  return <ul className="breakdown-list live-breakdown">
    {items.map(([label, value]) => <li className="breakdown-row" key={label}>
      <div className="breakdown-label"><span>{label}</span><b>{unit === 'percent' ? percent(value) : formatCount(value)}</b></div>
      <div className="breakdown-track" aria-hidden="true"><i style={{ width: Math.min(100, Math.max(0, value / maximum * 100)) + '%' }} /></div>
    </li>)}
  </ul>;
}

function ClientPicker({ clients, cliente, onSelect }: {
  clients: QueryResult<Cliente[]>;
  cliente: Cliente | null;
  onSelect: (cliente: Cliente | null) => void;
}) {
  const options = clients.data ?? [];
  const available = cliente && !options.some((option) => option.id === cliente.id) ? [cliente, ...options] : options;
  return <>
    <label className="filter-control live-client-select">
      <Icon name="user" size={15} /><span>Cliente</span>
      <select aria-label="Cliente" value={cliente?.id ?? ''} onChange={(event) => onSelect(available.find((item) => item.id === Number(event.target.value)) ?? null)}>
        <option value="">{clients.loading ? 'Carregando clientes…' : 'Selecione um cliente'}</option>
        {available.map((option) => <option key={option.id} value={option.id}>{option.nome} · #{option.idCliente}</option>)}
      </select>
    </label>
    {clients.error && <ApiNotice>{clients.error}</ApiNotice>}
  </>;
}

type ClientSelection = {
  date: string;
  cliente: Cliente | null;
  onSelect: (cliente: Cliente | null) => void;
  onClient: (cliente: Cliente) => void;
};

function Evidence({ items }: { items: string[] }) {
  return items.length > 0 && <ul className="live-evidence">{items.map((item, index) => <li key={index}>{item}</li>)}</ul>;
}

function PriorityTable({ data, clients, onSelect }: {
  data: Priorizacao;
  clients: Map<number, Cliente>;
  onSelect: (cliente: Cliente) => void;
}) {
  const items = [...data.determinados, ...data.indeterminados];
  const labels = { ALTA: 'Alta', MEDIA: 'Média', BAIXA: 'Baixa', INDETERMINADA: 'Indeterminada' };

  if (items.length === 0) return <div className="breakdown-empty">Nenhum cliente retornado para esta prioridade.</div>;
  return <div className="table-scroll live-table">
    <table>
      <thead><tr><th>Ordem</th><th>Cliente</th><th>Prioridade</th><th>Evidências</th></tr></thead>
      <tbody>{items.map((item, index) => {
        const cliente = clients.get(item.clienteId);
        const evidencias = data.justificativas[item.clienteId] ?? [];
        return <tr key={item.clienteId}>
          <td>{index < data.determinados.length ? index + 1 : '—'}</td>
          <td>{cliente ? <button className="text-button" onClick={() => onSelect(cliente)}>{cliente.nome}</button> : 'ID ' + item.clienteId}</td>
          <td><StatusPill tone={item.prioridade === 'ALTA' ? 'warning' : 'neutral'}>{labels[item.prioridade]}</StatusPill></td>
          <td>{evidencias.length > 0
            ? <details className="live-details"><summary>{formatCount(item.evidenciasConfirmadas)} confirmadas · Ver evidências</summary><Evidence items={evidencias} /></details>
            : formatCount(item.evidenciasConfirmadas)}</td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

export function Risks({ date, cliente, onSelect, onClient }: ClientSelection) {
  const clients = useQuery(api.clientes);
  const alerts = useQuery(date ? strategicApi.alertasFraude : null, date ? inicioDoPeriodo(date, 30) : '', date);
  const risk = useQuery(date && cliente ? strategicApi.riscoFinanceiro : null, cliente?.id ?? 0, date);
  const preventive = useQuery(date ? strategicApi.prioridadePreventiva : null, date);
  const clientsById = new Map(clients.data?.map((item) => [item.id, item]));
  const high = preventive.data?.determinados.filter((item) => item.prioridade === 'ALTA').length;

  return <div className="live-page">
    <div className="metric-grid three-metrics">
      <MetricCard label="Transações suspeitas" value={formatCount(alerts.data?.length)} icon="shield" accent="yellow" footnote="30 dias · PagBank" />
      <MetricCard label="Prioridade preventiva alta" value={formatCount(high)} icon="warning" footnote="Clientes na fila preventiva" />
      <MetricCard label="Prioridade indeterminada" value={formatCount(preventive.data?.indeterminados.length)} icon="users" accent="blue" footnote="Clientes na fila preventiva" />
    </div>
    <Panel title="Alertas de fraude" subtitle={date ? 'PagBank · ' + dateLabel(inicioDoPeriodo(date, 30)) + ' a ' + dateLabel(date) : 'PagBank · 30 dias'}>
      <DataState query={alerts} empty="Selecione uma data de referência.">
        {alerts.data?.length === 0 ? <div className="breakdown-empty">Nenhum alerta registrado no período.</div> :
          <div className="table-scroll live-table"><table>
            <thead><tr><th>Transação</th><th>Cliente</th><th>Data</th><th>Instituição</th><th>Score</th><th>Motivo</th></tr></thead>
            <tbody>{alerts.data?.map((alert) => {
              const client = clientsById.get(alert.clienteId);
              return <tr key={alert.id}>
                <td>#{alert.transacaoId}</td>
                <td>{client ? <button className="text-button" onClick={() => onClient(client)}>{client.nome}</button> : 'ID ' + alert.clienteId}</td>
                <td>{dateLabel(alert.dataHoraTransacao)}</td>
                <td>{alert.instituicaoOrigem === 'PAGBANK' ? 'PagBank' : alert.instituicaoOrigem}</td>
                <td>{alert.score == null ? '—' : percent(alert.score * 100)}</td>
                <td>{alert.motivo || '—'}</td>
              </tr>;
            })}</tbody>
          </table></div>}
      </DataState>
    </Panel>
    <Panel title="Risco financeiro do cliente" subtitle="Classificação e evidências da avaliação financeira">
      <ClientPicker clients={clients} cliente={cliente} onSelect={onSelect} />
      <DataState query={risk} empty={cliente ? 'Nenhuma avaliação financeira para a data selecionada.' : 'Selecione um cliente para consultar a avaliação.'}>
        {risk.data && <RiskResult data={risk.data} />}
      </DataState>
    </Panel>
    <Panel title="Fila preventiva" subtitle="Ordem e justificativas do backend">
      <DataState query={preventive} empty="Nenhuma prioridade preventiva para a data selecionada.">
        {preventive.data && <PriorityTable data={preventive.data} clients={clientsById} onSelect={onClient} />}
      </DataState>
    </Panel>
  </div>;
}

export function RiskResult({ data }: { data: Awaited<ReturnType<typeof strategicApi.riscoFinanceiro>> }) {
  return <div className="live-result">
    <div className="live-result-heading"><strong>Risco {(riskLabels[data.classificacao] ?? 'Indeterminado').toLowerCase()}</strong>
      <ResultStatus status={data.status} /></div>
    <p>{data.periodoDias} dias · {originLabel(data.origemDados)} · {dateLabel(data.dataReferencia)}</p>
    <Evidence items={data.evidencias} />
  </div>;
}

export function ForecastResult({ data }: { data: Awaited<ReturnType<typeof strategicApi.previsao>> }) {
  return <div className="live-result">
    <div className="live-result-heading"><strong>{money(data.resultadoFinanceiroPrevisto)}</strong><ResultStatus status={data.status} /></div>
    <p>Horizonte de {data.horizonteDias} dias após {dateLabel(data.dataReferencia)} · Janela de {data.periodoDias} dias · {originLabel(data.origemDados)}</p>
    <p className="live-caption">Modelo {data.versaoModelo || '—'} · Processamento {dateLabel(data.dataProcessamento)}</p>
  </div>;
}

export function Forecasts({ date, cliente, onSelect, onClient, onChat }: ClientSelection & { onChat: (cliente: Cliente) => void }) {
  const clients = useQuery(api.clientes);
  const forecast = useQuery(date && cliente ? strategicApi.previsao : null, cliente?.id ?? 0, date);

  return <div className="live-page">
    <Panel title="Recorte da previsão" subtitle="Janela de 30 dias · PagBank">
      <ClientPicker clients={clients} cliente={cliente} onSelect={onSelect} />
    </Panel>
    <DataState query={forecast} empty={cliente ? 'Nenhuma previsão processada para esta data.' : 'Selecione o cliente para consultar a previsão.'}>
      {forecast.data && <div className="forecast-highlight live-forecast">
        <div><div className="eyebrow">RESULTADO FINANCEIRO ESTIMADO</div><ForecastResult data={forecast.data} /></div>
        <div className="forecast-highlight-art"><div className="forecast-art-orbit" /><Icon name="trend" size={32} /></div>
      </div>}
    </DataState>
    {cliente && <div className="live-actions">
      <button className="button button-secondary" onClick={() => onClient(cliente)}>Abrir ficha</button>
      <button className="button button-primary" onClick={() => onChat(cliente)}><Icon name="chat" size={15} />Conversar com o agente virtual</button>
    </div>}
  </div>;
}

export function OpportunityDetails({ items }: { items: Oportunidade[] }) {
  return <ul className="live-opportunities">
    {items.map((item) => <li key={item.id}>
      <div className="live-result-heading">
        <strong>{opportunityLabels[item.categoria] ?? item.categoria}</strong>
        <StatusPill tone={item.statusCriterio === 'CONFIRMADO' ? 'good' : item.statusCriterio === 'INDETERMINADO' ? 'warning' : 'neutral'}>
          {criterionLabels[item.statusCriterio]}
        </StatusPill>
      </div>
      <small>{item.periodoDias} dias · {originLabel(item.origemDados)} · {dateLabel(item.dataReferencia)}</small>
      <p>{item.justificativa}</p>
      <Evidence items={item.evidencias} />
    </li>)}
  </ul>;
}

export function Opportunities({ date, cliente, onSelect, onClient }: ClientSelection) {
  const clients = useQuery(api.clientes);
  const evaluations = useQuery(date ? strategicApi.avaliacoes : null, date);
  const commercial = useQuery(date ? strategicApi.prioridadeComercial : null, date);
  const opportunities = useQuery(date && cliente ? strategicApi.oportunidades : null, cliente?.id ?? 0, date);
  const clientsById = new Map(clients.data?.map((item) => [item.id, item]));
  const confirmed = evaluations.data?.filter((item) => item.oportunidades.length > 0);
  const distribution: Record<string, number> = {};

  for (const evaluation of confirmed ?? []) {
    for (const category of new Set(evaluation.oportunidades)) {
      const label = opportunityLabels[category] ?? category;
      distribution[label] = (distribution[label] ?? 0) + 1;
    }
  }

  return <div className="live-page">
    <div className="dashboard-grid-main live-panels">
      <Panel title="Oportunidades confirmadas" subtitle="Quantidade de clientes por categoria">
        <DataState query={evaluations} empty="Selecione uma data de referência.">
          <HorizontalBreakdown unit="count" values={distribution} emptyLabel="Nenhuma oportunidade confirmada para esta data." />
        </DataState>
      </Panel>
      <Panel title="Clientes com oportunidades" subtitle={confirmed ? formatCount(confirmed.length) + ' clientes' : undefined}>
        <DataState query={evaluations} empty="Selecione uma data de referência.">
          {confirmed?.length === 0 ? <div className="breakdown-empty">Nenhum cliente com oportunidade confirmada.</div> :
            <div className="table-scroll live-table"><table>
              <thead><tr><th>Cliente</th><th>Categorias confirmadas</th></tr></thead>
              <tbody>{confirmed?.map((item) => {
                const client = clientsById.get(item.clienteId);
                return <tr key={item.clienteId}>
                  <td>{client ? <button className="text-button" onClick={() => onSelect(client)}>{client.nome}</button> : 'ID ' + item.clienteId}</td>
                  <td>{[...new Set(item.oportunidades)].map((category) => opportunityLabels[category] ?? category).join(' · ')}</td>
                </tr>;
              })}</tbody>
            </table></div>}
        </DataState>
      </Panel>
    </div>
    <Panel title="Oportunidades do cliente" action={cliente && <button className="text-button" onClick={() => onClient(cliente)}>Abrir ficha</button>}>
      <ClientPicker clients={clients} cliente={cliente} onSelect={onSelect} />
      <DataState query={opportunities} empty={cliente ? 'Nenhuma avaliação de oportunidades para esta data.' : 'Selecione um cliente para consultar as evidências.'}>
        {opportunities.data?.length ? <OpportunityDetails items={opportunities.data} /> : <div className="breakdown-empty">Nenhuma oportunidade retornada para este cliente.</div>}
      </DataState>
    </Panel>
    <Panel title="Fila comercial" subtitle="Ordem e justificativas do backend">
      <DataState query={commercial} empty="Nenhuma prioridade comercial para a data selecionada.">
        {commercial.data && <PriorityTable data={commercial.data} clients={clientsById} onSelect={onClient} />}
      </DataState>
    </Panel>
  </div>;
}

export function MovementComparison({ entradas, saidas }: { entradas?: number | null; saidas?: number | null }) {
  const rows = [['Entradas', entradas], ['Saídas', saidas]] as const;
  const maximum = Math.max(1, ...rows.map(([, value]) => Math.abs(value ?? 0)));
  if (entradas == null && saidas == null) return <EmptyState title="Sem movimentação processada" detail="Escolha uma data e um recorte com indicadores disponíveis." />;

  return <ul className="breakdown-list live-breakdown live-movement">
    {rows.map(([label, value]) => <li key={label} className="breakdown-row">
      <div className="breakdown-label"><span>{label}</span><b>{money(value)}</b></div>
      <div className="breakdown-track" aria-hidden="true"><i style={{ width: Math.abs(value ?? 0) / maximum * 100 + '%' }} /></div>
    </li>)}
  </ul>;
}

export function StrategicHeading({ screen }: { screen: 'riscos' | 'previsoes' | 'oportunidades' }) {
  if (screen === 'riscos') return <PageHeading eyebrow="AVALIAÇÃO DE RISCO" title="Riscos e fraudes" description="Investigue transações suspeitas e consulte a avaliação de risco financeiro." />;
  if (screen === 'previsoes') return <PageHeading eyebrow="ESTIMATIVA POR CLIENTE" title="Previsões financeiras" description="Consulte o resultado financeiro estimado para cada cliente." />;
  return <PageHeading eyebrow="ANÁLISE COMERCIAL" title="Oportunidades" description="Consulte avaliações por cliente, as evidências e a fila comercial." />;
}

