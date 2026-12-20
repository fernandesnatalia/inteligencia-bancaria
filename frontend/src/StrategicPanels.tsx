import { useState, type ReactNode } from 'react';
import { api, inicioDoPeriodo, type Cliente, type OrigemDados } from './api';
import {strategicApi, type CategoriaRisco, type Oportunidade, type Priorizacao, type StatusCriterio, type StatusResultado,
  type TipoOportunidade,} from './strategicApi';
import { ApiNotice, Icon, PageHeading, Panel, StatusPill, money, percent } from './ui';
import { useQuery, type QueryResult } from './useQuery';
import { DistributionChart } from './components/charts/DistributionChart';
import { BaseChart, chartTypography, categoryColor, chartColors, priorityColors, financialColors, institutionColors, evidenceColors, segmentationColors,}
  from './components/charts/BaseChart';
import { ComparisonChart } from './components/charts/ComparisonChart';
import { FraudTimelineChart } from './components/charts/FraudTimelineChart';
import { FraudScoreChart } from './components/charts/FraudScoreChart';
import { FraudHeatmapChart } from './components/charts/FraudHeatmapChart';
import { RiskFactorsChart } from './components/charts/RiskFactorsChart';
import { clientIdentifier } from './clientIdentifier';
import { KpiCard } from './components/analytics/KpiCard';
import { SegmentProfileChart } from './components/charts/SegmentProfileChart';
import { FinancialExposureChart } from './components/charts/FinancialExposureChart';
import { OpportunityMatrixChart } from './components/charts/OpportunityMatrixChart';
import { ForecastComparisonChart } from './components/charts/ForecastComparisonChart';
import { ForecastDistributionChart } from './components/charts/ForecastDistributionChart';

const riskLabels: Record<CategoriaRisco, string> = {
  ALTO: 'Alto', MODERADO: 'Moderado', BAIXO: 'Baixo', INDETERMINADO: 'Indeterminado',
};

function getRecordLabel<K extends string>(labels: Record<K, string>, value: string, fallback = value): string {
  return Object.prototype.hasOwnProperty.call(labels, value) ? labels[value as K] : fallback;
}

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
  return origin === 'PAGBANK'
      ? 'Relacionamento PagBank'
      : 'Visão integrada - Open Finance';
}

export function periodLabel(period: number) {
    return period === 0 ? 'Histórico completo' : `${period} dias`;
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

export function PercentageBars({values,}: { values?: Record<string, number> | null; }) {
  const entries = Object.entries(values ?? {})
      .filter(([, value]) => Number.isFinite(value) && value >= 0)
      .sort((a, b) => b[1] - a[1]);

  if (!entries.length) {
    return (
        <p className="breakdown-empty">
          Sem distribuição disponível.
        </p>
    );
  }

  return (
      <div className="financial-movement-bars percentage-bars">
        {entries.map(([name, value]) => (
            <div key={name}>
              <div className="overview-movement-label">
                <span>
                    {name.charAt(0).toUpperCase() + name.slice(1)}
                </span>

                <strong>
                  {value.toLocaleString('pt-BR', {
                    maximumFractionDigits: 2,
                  })}%
                </strong>
              </div>

              <div className="movement-track">
                <div
                    style={{
                      width: `${Math.min(value, 100)}%`,
                      backgroundColor: categoryColor(name),
                    }}
                />
              </div>
            </div>
        ))}
      </div>
  );
}

export function HorizontalBreakdown({values, unit = 'percent', emptyLabel = 'Sem distribuição disponível', colors}: { values?: Record<string, number> | null; unit?: 'percent' | 'count'; emptyLabel?: string; colors?: Record<string, string>; }) {
  const entries = Object.entries(values ?? {})
      .filter(([, value]) => Number.isFinite(value));

  if (!entries.length) {
    return <p className="breakdown-empty">{emptyLabel}</p>;
  }

  return <ComparisonChart
      values={Object.fromEntries(entries)}
      unit={unit}
      color={chartColors.mint}
      colors={colors}
  />;
}

export function ClientPicker({ clients, cliente, onSelect }: { clients: QueryResult<Cliente[]>; cliente: Cliente | null; onSelect: (cliente: Cliente | null) => void; }) {
  const [search, setSearch] = useState('');
  const [consent, setConsent] = useState('all');
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState(!cliente);

  const pageSize = 6;

  const filtered = (clients.data ?? [])
      .filter(item =>
          clientIdentifier(item.idCliente)
              .toUpperCase()
              .includes(search.trim().toUpperCase())
              && (consent === 'all' || item.openFinance === (consent === 'yes'))
      )
      .sort((a, b) => a.idCliente - b.idCliente);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages - 1);
  const visible = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  return <div className="client-explorer">

    {cliente && <div className="client-explorer-selection">

      <Icon name="user" size={26} />

      <div>
        <small>Cliente selecionado</small>

        <strong>
          {clientIdentifier(cliente.idCliente)}
        </strong>

        <span>
          {cliente.openFinance ? 'Open Finance consentido' : 'Relacionamento PagBank'}
        </span>
      </div>

      <button
          type="button"
          className="text-button"
          onClick={() => setExpanded(!expanded)}
      >
        {expanded ? 'Recolher lista' : 'Trocar cliente'}
      </button>

      <button
          type="button"
          className="text-button"
          onClick={() => {
            onSelect(null);
            setExpanded(true);
          }}
      >
        Limpar
      </button>

    </div>}

    {(expanded || !cliente) && <>

      <div className="client-explorer-filters">

        <label>
          <span>Identificador do cliente</span>

          <input
              aria-label="Pesquisar cliente por ID"
              placeholder="Ex.: CLI-00001185 ou 1185"
              value={search}
              onChange={event => {
                setSearch(event.target.value);
                setPage(0);
              }}
          />
        </label>

        <label>
          <span>Consentimento Open Finance</span>

          <select
              value={consent}
              onChange={event => {
                setConsent(event.target.value);
                setPage(0);
              }}
          >
            <option value="all">Todos os clientes</option>
            <option value="yes">Com consentimento</option>
            <option value="no">Sem consentimento</option>
          </select>
        </label>

      </div>

      <DataState
          query={clients}
          empty="Nenhum cliente disponível."
      >

        <p className="live-caption">
          {formatCount(filtered.length)} de {
          formatCount(clients.data?.length)
        } clientes encontrados
        </p>

        <div className="client-explorer-list">

          {visible.map(item => <button
              type="button"
              key={item.id}
              className={
                  'client-explorer-option' +
                  (cliente?.id === item.id ? ' selected' : '')
              }
              onClick={() => {
                onSelect(item);
                setExpanded(false);
              }}
          >
            <Icon name="user" size={22} />

            <div>
              <strong>
                {clientIdentifier(item.idCliente)}
              </strong>

              <small>
                {item.openFinance
                    ? 'Open Finance consentido'
                    : 'Sem consentimento'}
              </small>
            </div>

            <Icon
                name={cliente?.id === item.id ? 'check' : 'arrow'}
                size={17}
            />
          </button>)}

          {!filtered.length &&
              <p className="breakdown-empty">
                Nenhum cliente corresponde aos filtros.
              </p>}

        </div>

        {pages > 1 && <div className="client-explorer-pagination">

          <button
              type="button"
              className="text-button"
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
          >
            Anterior
          </button>

          <span>
            Página {currentPage + 1} de {pages}
          </span>

          <button
              type="button"
              className="text-button"
              disabled={currentPage + 1 >= pages}
              onClick={() => setPage(currentPage + 1)}
          >
            Próxima
          </button>

        </div>}

      </DataState>

    </>}

  </div>;
}

type ClientSelection = {
  date: string;
  cliente: Cliente | null;
  onSelect: (cliente: Cliente | null) => void;
  onClient: (cliente: Cliente) => void;
};

function Evidence({ items, percentageFields = [], }: { items: string[]; percentageFields?: string[]; }) {
  const labels: Record<string, string> = {
    ALTO: 'Alto',
    MODERADO: 'Moderado',
    BAIXO: 'Baixo',
    CONFIRMADO: 'Confirmado',
    NAO_CONFIRMADO: 'Não confirmado',
    INDETERMINADO: 'Indeterminado',
  };

  const monetaryFields = [
    'Resultado atual',
    'Resultado anterior',
    'Resultado previsto',
    'Saldo atual',
    'Saldo anterior',
    'Entradas',
    'Parcelas',
  ];

  const formatEvidence = (evidence: string) =>
      evidence.split('|').map(part => {
        const match = /^([^:]+):\s*(.+)$/.exec(part.trim());

        if (!match) return part.trim();

        const rawLabel = match[1].trim();
        const label = getRecordLabel(opportunityLabels, rawLabel);
        const value = match[2].trim();

        if (!value || /^(null|undefined|nan|[+-]?infinity|n\/a)$/i.test(value)
        ) {
          return `${label}: Indisponível`;
        }

        if (labels[value]) {
          return `${label}: ${labels[value]}`;
        }

        const numericValue = Number(value);

        if (Number.isFinite(numericValue)) {
            const formatted = percentageFields.includes(rawLabel)
                ? percent(numericValue, 2)
                : monetaryFields.includes(label)
                    ? money(numericValue)
                    : numericValue.toLocaleString('pt-BR', {
                        maximumFractionDigits: 2,
                    });

          return `${label}: ${formatted}`;
        }

        return `${label}: ${value}`;
      }).join(' | ');

  return items.length > 0 && (
      <ul className="live-evidence">
        {items.map((item, index) => (
            <li key={index}>
              {formatEvidence(item)}
            </li>
        ))}
      </ul>
  );
}

type ReferenceMetric = {
  label: string;
  value: string;
  note?: string;
  accent?: 'lime' | 'danger' | 'gradient';
  onClick?: () => void;
  progress?: number;
};

export function ReferenceMetrics({items, className,}: { items: ReferenceMetric[]; className: string; }) {
  return (
      <div className={'analytics-kpi-grid ' + className}>
        {items.map(item => {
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
              <div key={item.label}>
                {card}

                {item.progress != null && (
                    <div className="priority-bar-track kpi-progress">
                      <div
                          style={{
                            width: `${item.progress}%`,
                            backgroundColor: chartColors.mint,
                          }}
                      />
                    </div>
                )}
              </div>
          );
        })}
      </div>
  );
}

export function StrategicInsight({title, paragraphs,}: { title: string; paragraphs: string[]; }) {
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

export function CompositionBar({items,}: { items: { label: string; value: number; color: string; }[]; }) {
  const total = items.reduce(
      (sum, item) => sum + item.value, 0,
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

export function PriorityBars({values,}: { values?: Record<string, number> | null; }) {
  const levels = ['Alta', 'Média', 'Baixa', 'Indeterminada'];

  const total = levels.reduce(
      (sum, level) => sum + (values?.[level] ?? 0),
      0,
  );

  if (!values || !total) {
    return (
        <p className="live-caption">
          Sem prioridades disponíveis.
        </p>
    );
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

                  <span>
                    {formatCount(count)} · {percent(percentage)}
                  </span>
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

function PriorityTable({data, clients, onSelect,}: { data: Priorizacao; clients: Map<number, Cliente>; onSelect: (cliente: Cliente) => void; }) {
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('TODOS');
  const [page, setPage] = useState(1);

  const [sort, setSort] = useState<{
    field: 'client' | 'priority';
    direction: 'asc' | 'desc';
  } | null>(null);

  const changeSort = (field: 'client' | 'priority') => {
    setSort(current => ({
      field,
      direction:
          current?.field === field && current.direction === 'asc'
              ? 'desc'
              : 'asc',
    }));

    setPage(1);
  };

  const priorityOrder = {
    BAIXA: 1,
    MEDIA: 2,
    ALTA: 3,
    INDETERMINADA: 4,
  };

  const items = [
    ...data.determinados,
    ...data.indeterminados,
  ];

  const labels = {
    ALTA: 'Alta',
    MEDIA: 'Média',
    BAIXA: 'Baixa',
    INDETERMINADA: 'Indeterminada',
  };

  const filtered = items.filter(item => {
    const client = clients.get(item.clienteId);

    return (
        (priority === 'TODOS' || item.prioridade === priority) &&
        (!search.trim() || (
            client &&
            clientIdentifier(client.idCliente)
                .toUpperCase()
                .includes(search.trim().toUpperCase())
        ))
    );
  });

  if (sort) {
    filtered.sort((a, b) => {
      const direction = sort.direction === 'asc' ? 1 : -1;

      if (sort.field === 'client') {
        const clientA = clients.get(a.clienteId);
        const clientB = clients.get(b.clienteId);

        if (!clientA || !clientB) {
          return clientA ? -1 : clientB ? 1 : 0;
        }

        return (clientA.idCliente - clientB.idCliente) * direction;
      }

      if (a.prioridade === 'INDETERMINADA') {
        return b.prioridade === 'INDETERMINADA' ? 0 : 1;
      }

      if (b.prioridade === 'INDETERMINADA') {
        return -1;
      }

      return (
          priorityOrder[a.prioridade] -
          priorityOrder[b.prioridade]
      ) * direction;
    });
  }

  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * 10, currentPage * 10,);

  return <>

    <div className="list-toolbar">
      <label className="search-box">
        <Icon name="search" size={17} />

        <input
            aria-label="Buscar por identificador do cliente"
            placeholder="Buscar por identificador do cliente"
            value={search}
            onChange={event => {
              setSearch(event.target.value);
              setPage(1);
            }}
        />
      </label>
    </div>

    <div className="priority-filter-buttons">
      {[
        ['TODOS', 'Todos'],
        ...Object.entries(labels),
      ].map(([key, label]) => (
          <button
              key={key}
              className="assistant-access-button"
              aria-pressed={priority === key}
              onClick={() => {
                setPriority(key);
                setPage(1);
              }}
          >
            {label} ({
            key === 'TODOS' ? items.length : items.filter(item => item.prioridade === key).length
          })
          </button>
      ))}
    </div>

    {visible.length > 0 ? (
        <div className="table-scroll live-table priority-table">
          <table className="priority-fixed-table">

            <colgroup>
              <col className="priority-column-client" />
              <col className="priority-column-level" />
              <col className="priority-column-evidence" />
            </colgroup>

            <thead>
            <tr>
              <th>
                <button
                    className="table-sort"
                    onClick={() => changeSort('client')}
                >
                  Cliente
                  <span>
          {sort?.field === 'client'
              ? sort.direction === 'asc' ? '↑' : '↓'
              : '↕'}
        </span>
                </button>
              </th>

              <th>
                <button
                    className="table-sort"
                    onClick={() => changeSort('priority')}
                >
                  Prioridade
                  <span>
          {sort?.field === 'priority'
              ? sort.direction === 'asc' ? '↑' : '↓'
              : '↕'}
        </span>
                </button>
              </th>

              <th>Evidências</th>
            </tr>
            </thead>

            <tbody>
            {visible.map(item => {
              const client = clients.get(item.clienteId);
              const evidences = data.justificativas[item.clienteId] ?? [];

              return (
                  <tr key={item.clienteId}>

                    <td>
                      {client ? (
                          <button
                              className="text-button client-identifier"
                              onClick={() => onSelect(client)}
                          >
                            {clientIdentifier(client.idCliente)}
                          </button>
                      ) : 'Identificador indisponível'}
                    </td>

                    <td
                        style={{
                          color: priorityColors[labels[item.prioridade]],
                        }}
                    >
                      {labels[item.prioridade]}
                    </td>

                    <td>
                      {evidences.length > 0 ? (
                          <details className="live-details">
                            <summary>
                              {formatCount(item.evidenciasConfirmadas)}
                              {' '}confirmadas
                            </summary>

                            <Evidence items={evidences} />
                          </details>
                      ) : (
                          formatCount(item.evidenciasConfirmadas)
                      )}
                    </td>

                  </tr>
              );
            })}
            </tbody>

          </table>
        </div>
    ) : (
        <p className="breakdown-empty">
          Nenhum cliente encontrado.
        </p>
    )}

    <div className="client-explorer-pagination priority-pagination">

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

        <span>{currentPage} de {pages}</span>

        <button
            className="assistant-access-button"
            disabled={currentPage === pages}
            onClick={() => setPage(currentPage + 1)}
        >
          ›
        </button>

      </div>
    </div>

  </>;
}

export function Risks({date, onClient, canViewPortfolio,}: ClientSelection & { canViewPortfolio: boolean; }) {
  const [selectedAlertId, setSelectedAlertId] = useState('');
  const clients = useQuery(api.clientes);
  const alerts = useQuery(date ? strategicApi.alertasFraude : null, date ? inicioDoPeriodo(date, 30) : '', date);
  const preventive = useQuery(date ? strategicApi.prioridadePreventiva : null, date);
  const portfolio = useQuery(date && canViewPortfolio ? strategicApi.analiseCarteira : null, date,);
  const determined = preventive.data?.determinados.length;

  const exposure = portfolio.data?.exposicoes.filter(
      item =>
          item.comprometimento != null &&
          Number.isFinite(item.comprometimento) &&
          item.resultadoFinanceiro != null &&
          Number.isFinite(item.resultadoFinanceiro)
  );

  const attention = exposure?.filter(
      item =>
          item.comprometimento! >= 100 &&
          item.resultadoFinanceiro! < 0
  ).length;

  const clientsById = new Map(clients.data?.map(item => [item.id, item]));

  const high = preventive.data?.determinados.filter(item => item.prioridade === 'ALTA').length;
  const medium = preventive.data?.determinados.filter(item => item.prioridade === 'MEDIA').length;
  const low = preventive.data?.determinados.filter(item => item.prioridade === 'BAIXA').length;
  const undetermined = preventive.data?.indeterminados.length;

  const total = preventive.data
      ? preventive.data.determinados.length + preventive.data.indeterminados.length
      : undefined;

  const affectedClients = alerts.data
      ? new Set(alerts.data.map(alert => alert.clienteId)).size
      : undefined;

  const distribution = preventive.data
      ? {
        Alta: high ?? 0,
        Média: medium ?? 0,
        Baixa: low ?? 0,
        Indeterminada: undetermined ?? 0,
      }
      : undefined;

  const share = (value?: number) => total && value != null ? percent(value / total * 100) : '—';

  const fraudInstitutions: Record<string, number> = {};

  for (const alert of alerts.data ?? []) {
    const institution = alert.instituicaoOrigem;

    fraudInstitutions[institution] = (fraudInstitutions[institution] ?? 0) + 1;
  }

  const alertCount = alerts.data?.length;

  const selectedAlert = alerts.data?.find(alert => String(alert.id) === selectedAlertId);

  const selectedAlertClient = selectedAlert
      ? clientsById.get(selectedAlert.clienteId)
      : undefined;

  return <div className="reference-page risk-page">

    <h2 className="history-chart-heading">
      Inteligência preventiva
    </h2>

    <DataState
        query={preventive}
        empty="Nenhuma priorização preventiva disponível."
    >
      <ReferenceMetrics
          className="macro-metrics risk-metrics"
          items={[
            {
              label: 'Clientes avaliados',
              value: formatCount(total),
              note: 'Total de clientes avaliados',
            },
            {
              label: 'Prioridade alta',
              value: formatCount(high),
              note: share(high) + ' dos avaliados',
              accent: 'danger',
            },
            {
              label: 'Indeterminada',
              value: formatCount(undetermined),
              note: share(undetermined) + ' dos avaliados',
            },
            {
              label: 'Classificações conclusivas',
              value:
                  formatCount(determined) +
                  ' de ' +
                  formatCount(total),
              note: share(determined) + ' dos avaliados',
              progress: total && determined != null
                  ? determined / total * 100
                  : undefined,
            },
          ]}
      />

      <div className={
        canViewPortfolio
            ? 'financial-history-grid risk-grid risk-preventive-grid'
            : 'reference-page'
      }>

        <Panel
            title="Prioridade preventiva"
            subtitle="Distribuição dos clientes avaliados"
            className="reference-panel risk-panel"
        >
          <PriorityBars values={distribution} />

          <StrategicInsight
              title="Leitura da prioridade preventiva"
              paragraphs={[
                `A classificação preventiva identifica ${share(high)} dos clientes avaliados com prioridade alta de acompanhamento.`,

                `Em ${share(undetermined)} das avaliações, as evidências disponíveis não permitem concluir a prioridade preventiva. A classificação indeterminada não representa ausência de risco.`,
              ]}
          />
        </Panel>

        {canViewPortfolio && (
            <Panel
                title="Exposição financeira"
                subtitle="Comprometimento e resultado financeiro"
                className="reference-panel risk-panel"
            >
              <DataState
                  query={portfolio}
                  empty="Indicadores de exposição indisponíveis."
              >
                <ReferenceMetrics
                    className="macro-metrics risk-exposure-metrics"
                    items={[
                      {
                        label: 'Clientes em situação de atenção',
                        value: formatCount(attention),
                        accent: 'danger',
                      },
                      {
                        label: 'Clientes com indicadores disponíveis',
                        value: formatCount(exposure?.length) + ' de ' + formatCount(portfolio.data?.registrosIndicadores),
                      },
                    ]}
                />

                <StrategicInsight
                    title="Leitura da exposição financeira"
                    paragraphs={[
                      'A região de atenção reúne clientes com comprometimento igual ou superior a 100% e resultado financeiro negativo.',

                      portfolio.data && exposure
                          ? `Para ${formatCount(portfolio.data.registrosIndicadores - exposure.length)} registros, não estão disponíveis ambos os indicadores necessários à comparação.`
                          : 'A disponibilidade dos indicadores limita a abrangência da análise.',

                      'A exposição financeira complementa a avaliação preventiva, sem substituir a classificação de risco.',
                    ]}
                />
              </DataState>
            </Panel>
        )}

      </div>

    </DataState>

    {canViewPortfolio && (
        <DataState
            query={portfolio}
            empty="Indicadores de exposição indisponíveis."
        >
          {portfolio.data && (
              <FinancialExposureChart data={portfolio.data} />
          )}
        </DataState>
    )}

    <Panel
        title="Incidência dos fatores de risco"
        subtitle={
            'Distribuição das evidências financeiras por critério · ' +
            formatCount(total) + ' clientes avaliados'
        }
        className="reference-panel"
    >
      <DataState
          query={preventive}
          empty="Nenhuma avaliação preventiva disponível."
      >
        {preventive.data && (
            <RiskFactorsChart data={preventive.data} />
        )}
      </DataState>
    </Panel>

    <h2 className="history-chart-heading">
      Monitoramento transacional
    </h2>

    <DataState
        query={alerts}
        empty="Nenhum resultado de monitoramento disponível."
    >

      <div className="financial-history-grid risk-grid risk-monitoring-grid">

        <Panel
            title="Alertas transacionais"
            subtitle="Últimos 30 dias · Relacionamento PagBank"
            className="reference-panel risk-panel"
        >
          <ReferenceMetrics
              className="macro-metrics risk-alert-metrics"
              items={[
                {
                  label: 'Alertas transacionais',
                  value: formatCount(alertCount),
                  accent: 'danger',
                },
                {
                  label: 'Clientes com alertas',
                  value: formatCount(affectedClients),
                },
              ]}
          />

          <CompositionBar
              items={Object.entries(fraudInstitutions).map(
                  ([institution, value]) => ({
                    label: institution === 'PAGBANK'
                        ? 'PagBank'
                        : institution,
                    value,
                    color: institutionColors[institution]
                        ?? chartColors.neutral,
                  })
              )}
          />
        </Panel>

        <Panel
            title="Abrangência do monitoramento"
            subtitle="Escopo da análise transacional"
            className="reference-panel risk-panel"
        >
          <StrategicInsight
              title="Elegibilidade transacional"
              paragraphs={[
                'O detector avalia movimentações compatíveis com os atributos necessários ao modelo.',

                'A consulta disponibiliza as transações sinalizadas, mas não informa a quantidade total de movimentações avaliadas.',

                'Transações não avaliadas não devem ser interpretadas como livres de suspeitas.',
              ]}
          />
        </Panel>

      </div>

      <div className="financial-history-grid risk-grid risk-chart-grid">

        <Panel
            title="Evolução temporal dos alertas"
            subtitle="Distribuição diária das ocorrências"
            className="reference-panel risk-panel"
        >
          <FraudTimelineChart alerts={alerts.data ?? []} />

          <p className="live-caption">
            A distribuição temporal identifica datas de maior concentração das movimentações sinalizadas,
            orientando o acompanhamento das ocorrências.
          </p>
        </Panel>

        <Panel
            title="Distribuição dos scores"
            subtitle="Pontuações dos alertas recuperados"
            className="reference-panel risk-panel"
        >
          <FraudScoreChart alerts={alerts.data ?? []} />

          <p className="live-caption">
            O score representa a sinalização produzida pelo modelo, não necessariamente uma probabilidade
            calibrada de fraude.
          </p>
        </Panel>

      </div>

      <Panel
          title="Concentração temporal dos alertas"
          subtitle="Distribuição por dia da semana e faixa horária"
          className="reference-panel"
      >
        <FraudHeatmapChart alerts={alerts.data ?? []} />
      </Panel>

      <Panel
          title="Síntese do monitoramento transacional"
          className="reference-panel"
      >
        <div className="strategic-synthesis">

          <StrategicInsight
              title="Alcance do monitoramento"
              paragraphs={[
                `Foram recuperados ${formatCount(alertCount)} alertas transacionais, associados a ${formatCount(affectedClients)} clientes distintos.`,

                'A análise da distribuição temporal, das instituições e dos scores permite contextualizar as ocorrências e complementar a investigação individual. Um mesmo cliente pode apresentar múltiplos alertas.',
              ]}
          />

          <StrategicInsight
              title="Limites da interpretação"
              paragraphs={[
                'Os alertas representam suspeitas, não fraudes confirmadas. A ausência de alertas não comprova a ausência de transações suspeitas.',

                'Os resultados devem ser interpretados considerando o escopo do detector e a disponibilidade de informações transacionais.',
              ]}
          />

        </div>

      </Panel>

    </DataState>

    <h2 className="history-chart-heading">
      Consulta e acompanhamento
    </h2>

    <Panel
        title="Priorização do acompanhamento"
        subtitle="Consulta das prioridades e evidências individuais"
        className="reference-panel clients-panel"
    >
        <div className="risk-transaction-selection">

            <label htmlFor="risk-transaction">
                Consultar transações sinalizadas
            </label>

            <div className="risk-transaction-controls">

                <select
                    id="risk-transaction"
                    value={selectedAlert
                        ? String(selectedAlert.id)
                        : ''}
                    onChange={event =>
                        setSelectedAlertId(event.target.value)
                    }
                >
                    <option value="">
                        Selecione uma transação
                    </option>

                    {(alerts.data ?? []).map(alert => {
                        const client = clientsById.get(alert.clienteId);

                        return (
                            <option
                                key={alert.id}
                                value={String(alert.id)}
                                disabled={!client}
                            >
                                {`Transação ${alert.transacaoId} · ${dateLabel(alert.dataHoraTransacao)} · ${
                                    client
                                        ? clientIdentifier(client.idCliente)
                                        : 'Identificador indisponível'
                                }`}
                            </option>
                        );
                    })}
                </select>

                <button
                    className="assistant-access-button"
                    disabled={!selectedAlertClient}
                    onClick={() => {
                        if (selectedAlertClient) {
                            onClient(selectedAlertClient);
                        }
                    }}
                >
                    Abrir ficha
                </button>
            </div>
        </div>

      <DataState
          query={preventive}
          empty="Nenhuma prioridade preventiva disponível."
      >
        {preventive.data && (
            <PriorityTable
                data={preventive.data}
                clients={clientsById}
                onSelect={onClient}
            />
        )}
      </DataState>
    </Panel>

  </div>;
}

type ClientCriterion = {
    id: string;
    title: string;
    status: string;
    details: ReactNode;
};

function ClientCriteriaTable({items, commercial = false,}: { items: ClientCriterion[]; commercial?: boolean; }) {
    const [selected, setSelected] = useState<string | null>(null);
    const active = items.find(item => item.id === selected);

    return (
        <>
            <div className="table-scroll">
                <table className="client-criteria-table">
                    <thead>
                    <tr>
                        <th>{commercial ? 'Oportunidade' : 'Critério avaliado'}</th>
                        <th>{commercial ? 'Avaliação' : 'Resultado'}</th>
                        <th>{commercial ? 'Fundamentação' : 'Evidências'}</th>
                    </tr>
                    </thead>

                    <tbody>
                    {items.map(item => (
                        <tr key={item.id}>
                            <td>{item.title}</td>
                            <td>
                                <span
                                    className="client-criterion-status"
                                    data-status={item.status}
                                >
                                    {getRecordLabel(
                                        criterionLabels,
                                        item.status,
                                        'Indisponível'
                                    )}
                                </span>
                            </td>

                            <td>
                                <button
                                    type="button"
                                    className="text-button client-evidence-toggle"
                                    aria-expanded={selected === item.id}
                                    onClick={() => setSelected(
                                        selected === item.id ? null : item.id
                                    )}
                                >
                                    {selected === item.id
                                        ? 'Ocultar evidências'
                                        : 'Ver evidências'}

                                    <span>{selected === item.id ? '⌃' : '⌄'}</span>
                                </button>
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>

            {active && (
                <div className="client-evidence-panel">
                    <h3>{active.title}</h3>
                    {active.details}
                </div>
            )}
        </>
    );
}

export function RiskResult({data,}: { data: Awaited<ReturnType<typeof strategicApi.riscoFinanceiro>>; }) {
    const criteria = data.evidencias.map((item, index) => {
        const [criterion, ...evidence] = item.split('|');
        const [title, status] = criterion.split(':');

        return {
            id: String(index),
            title: title.trim(),
            status: status?.trim() || 'INDETERMINADO',
            evidence: evidence.map(value => value.trim()),
        };
    });

    const confirmed = criteria.filter(item => item.status === 'CONFIRMADO').length;
    const notConfirmed = criteria.filter(item => item.status === 'NAO_CONFIRMADO').length;
    const undetermined = criteria.filter(item => item.status === 'INDETERMINADO').length;

    return (
        <div className="client-risk-result">
            <div className="client-risk-header">
                <div>
                    <p className="live-caption">
                        {periodLabel(data.periodoDias)} · {originLabel(data.origemDados)}
                        {' · '}{dateLabel(data.dataReferencia)}
                    </p>

                    <ResultStatus status={data.status} />
                </div>

                <div
                    className="client-risk-classification"
                    data-risk={data.classificacao}
                >
                    <span>Classificação de risco</span>

                    <strong>
                        {getRecordLabel(
                            riskLabels,
                            data.classificacao,
                            'Indeterminado'
                        )}
                    </strong>
                </div>
            </div>

            <ReferenceMetrics
                className="client-risk-metrics"
                items={[
                    {
                        label: 'Critérios confirmados',
                        value: formatCount(confirmed),
                        accent: 'danger',
                    },
                    {
                        label: 'Não confirmados',
                        value: formatCount(notConfirmed),
                        accent: 'gradient',
                    },
                    {
                        label: 'Indeterminados',
                        value: formatCount(undetermined),
                    },
                ]}
            />

            <div className="client-risk-composition">
                <CompositionBar
                    items={[
                        {
                            label: 'Confirmados',
                            value: confirmed,
                            color: chartColors.danger,
                        },
                        {
                            label: 'Não confirmados',
                            value: notConfirmed,
                            color: chartColors.mint,
                        },
                        {
                            label: 'Indeterminados',
                            value: undetermined,
                            color: chartColors.neutral,
                        },
                    ]}
                />
            </div>

            <ClientCriteriaTable
                items={criteria.map(item => ({
                    id: item.id,
                    title: item.title,
                    status: item.status,
                    details: (
                        <Evidence
                            items={item.evidence}
                            percentageFields={[
                                'Entradas',
                                'Parcelas',
                                'Variação',
                                'Coeficiente de variação',
                            ]}
                        />
                    ),
                }))}
            />

            <StrategicInsight
                title="Leitura preventiva"
                paragraphs={[
                    confirmed > 0
                        ? `Foram identificados ${confirmed} critérios de risco confirmados. As evidências disponíveis 
                        permitem compreender os fatores relevantes para o acompanhamento das condições financeiras do cliente.`
                        : 'Não foram identificados critérios confirmados entre as avaliações retornadas. Esse resultado ' +
                        'deve ser interpretado considerando a disponibilidade das informações e os critérios indeterminados.',
                ]}
            />
        </div>
    );
}

export function ForecastResult({ data }: { data: Awaited<ReturnType<typeof strategicApi.previsao>> }) {
  return <div className="live-result">
    <div className="live-result-heading"><strong>{money(data.resultadoFinanceiroPrevisto)}</strong><ResultStatus status={data.status} /></div>
    <p>Horizonte de {data.horizonteDias} dias após {dateLabel(data.dataReferencia)} · Janela de análise: {periodLabel(data.periodoDias)} · {originLabel(data.origemDados)}</p>
    <p className="live-caption">Modelo {data.versaoModelo || '—'} · Processamento {dateLabel(data.dataProcessamento)}</p>
  </div>;
}

export function Forecasts({date, cliente, onSelect, onClient, canViewPortfolio,}: ClientSelection & { canViewPortfolio: boolean }) {

    const clients = useQuery(api.clientes);

    const portfolio = useQuery(date && canViewPortfolio ? strategicApi.analiseCarteira : null, date,);

    const forecast = useQuery(date && cliente ? strategicApi.previsao : null, cliente?.id ?? 0, date, 30, 'PAGBANK',);

    const observed = useQuery(date && cliente ? api.indicadoresCliente : null, cliente?.id ?? 0, date, 30, 'PAGBANK',);

    const values = (portfolio.data?.previsoes ?? [])
        .map(item => item.resultadoPrevisto)
        .filter(Number.isFinite)
        .sort((a, b) => a - b);

    const total = values.length;
    const registered = portfolio.data?.registrosPrevisoes;
    const population = clients.data?.length;

    const coverage = population
        ? total / population * 100
        : undefined;

    const negative = values.filter(value => value < 0).length;
    const positive = values.filter(value => value > 0).length;
    const neutral = total - negative - positive;

    const average = total
        ? values.reduce((sum, value) => sum + value, 0) / total
        : undefined;

    const middle = Math.floor(total / 2);

    const median = total
        ? total % 2
            ? values[middle]
            : (values[middle - 1] + values[middle]) / 2
        : undefined;

    const previous = observed.data?.status === 'PROCESSADO'
        ? observed.data.resultadoFinanceiro
        : null;

    const predicted = forecast.data?.status === 'PROCESSADO'
        ? forecast.data.resultadoFinanceiroPrevisto
        : null;

    const variation = previous != null && predicted != null
        ? predicted - previous
        : null;

    const perspective = variation == null
        ? 'Indisponível'
        : variation < 0
            ? 'Redução estimada'
            : variation > 0
                ? 'Crescimento estimado'
                : 'Sem variação estimada';

    const individualReading = previous != null && predicted != null
        ? previous < 0 && predicted > 0
            ? 'A estimativa indica uma possível transição de resultado deficitário para superavitário, sugerindo uma ' +
            'perspectiva de recuperação do equilíbrio entre entradas e saídas. Essa condição pode subsidiar o ' +
            'acompanhamento da reorganização financeira e da capacidade de recuperação do cliente.'

            : previous > 0 && predicted < 0
                ? 'A estimativa indica uma possível transição de resultado superavitário para deficitário, sinalizando ' +
                'uma perspectiva de deterioração do equilíbrio entre entradas e saídas. Essa condição reforça a importância ' +
                'do acompanhamento preventivo e da avaliação dos fatores associados ao comportamento financeiro do cliente.'

                : predicted > previous
                    ? 'O resultado financeiro estimado é superior ao observado nos últimos 30 dias, indicando uma perspectiva ' +
                    'de melhoria das condições financeiras. A magnitude dessa evolução deve ser analisada em conjunto com o ' +
                    'comportamento das receitas, despesas e demais indicadores individuais.'

                    : predicted < previous
                        ? 'O resultado financeiro estimado é inferior ao observado nos últimos 30 dias, indicando uma ' +
                        'perspectiva de redução do resultado financeiro. Essa condição merece acompanhamento considerando ' +
                        'a capacidade financeira do cliente e seu comportamento transacional.'

                        : 'O resultado financeiro estimado permanece equivalente ao observado nos últimos 30 dias. Essa ' +
                        'estabilidade deve ser interpretada considerando a condição financeira atual e os demais indicadores ' +
                        'individuais.'

        : 'A interpretação da perspectiva financeira individual depende da disponibilidade dos resultados observado e ' +
        'previsto para os respectivos períodos de análise.';

    return (
        <div className="reference-page forecast-page">

            {canViewPortfolio && (
                <section className="forecast-section">

                    <h2 className="history-chart-heading">
                        Perspectivas financeiras da carteira
                    </h2>

                    <p className="live-caption">
                        Horizonte de previsão de 30 dias · Relacionamento PagBank
                    </p>

                    <DataState
                        query={portfolio}
                        empty="Nenhuma previsão disponível para esta referência."
                    >
                        <ReferenceMetrics
                            className="macro-metrics forecast-metrics"
                            items={[
                                {
                                    label: 'Previsões disponíveis',
                                    value: population != null
                                        ? formatCount(total) + ' de ' + formatCount(population)
                                        : formatCount(total),
                                    note: coverage != null
                                        ? percent(coverage) + ' de cobertura da base de clientes'
                                        : formatCount(registered) + ' registros de previsão',
                                },
                                {
                                    label: 'Resultado previsto médio',
                                    value: money(average),
                                    note: 'Por cliente com previsão',
                                },
                                {
                                    label: 'Resultado previsto mediano',
                                    value: money(median),
                                    note: 'Valor central das previsões',
                                },
                            ]}
                        />

                        <div className="forecast-portfolio-grid">

                            <Panel
                                title="Distribuição das previsões financeiras"
                                subtitle="Quantidade de clientes por faixa de resultado estimado"
                                className="reference-panel"
                            >
                                {portfolio.data && (
                                    <ForecastDistributionChart data={portfolio.data} />
                                )}
                            </Panel>

                            <Panel
                                title="Composição das previsões"
                                className="reference-panel"
                            >
                                <CompositionBar
                                    items={[
                                        {
                                            label: 'Resultados positivos',
                                            value: positive,
                                            color: chartColors.mint,
                                        },
                                        {
                                            label: 'Resultados negativos',
                                            value: negative,
                                            color: chartColors.danger,
                                        },
                                        {
                                            label: 'Resultados iguais a zero',
                                            value: neutral,
                                            color: chartColors.neutral,
                                        },
                                    ]}
                                />

                                <p className="forecast-reading-note">
                                    {total
                                        ? negative > positive
                                        ? 'A predominância de resultados negativos indica uma perspectiva de desequilíbrio entre entradas ' +
                                            'e saídas para uma parcela relevante dos clientes com previsão disponível. Esse cenário reforça ' +
                                            'a importância do acompanhamento das condições financeiras e da avaliação preventiva das necessidades ' +
                                            'de relacionamento bancário.'
                                        : positive > negative
                                        ? 'A predominância de resultados positivos indica uma perspectiva favorável de equilíbrio entre entradas ' +
                                                'e saídas. Esse cenário pode subsidiar a identificação de oportunidades de organização financeira, ' +
                                                'formação de reservas e desenvolvimento do relacionamento bancário.'
                                        : 'A equivalência entre as quantidades de resultados positivos e negativos evidencia a importância da ' +
                                                'análise individual, considerando a magnitude das estimativas e as particularidades financeiras ' +
                                                'de cada cliente.'
                                        : 'Não há resultados disponíveis para interpretar a composição das previsões financeiras.'}
                                </p>
                            </Panel>

                        </div>

                        <Panel
                            title="Síntese das perspectivas financeiras"
                            className="reference-panel"
                        >
                            <div className="strategic-synthesis">

                                <StrategicInsight
                                    title="Equilíbrio financeiro futuro"
                                    paragraphs={[
                                        total
                                            ? `Entre as ${formatCount(total)} previsões disponíveis, ${formatCount(negative)} apresentam r
                                            esultados negativos, correspondendo a ${percent(negative / total * 100)} da população analisada. 
                                            A proporção de resultados deficitários permite dimensionar a perspectiva de desequilíbrio entre 
                                            entradas e saídas no horizonte analisado.`
                                            : 'Não há previsões disponíveis para avaliar as perspectivas de equilíbrio financeiro da carteira.',

                                        'A análise dessa distribuição contribui para identificar condições que merecem acompanhamento preventivo, ' +
                                        'considerando também os indicadores financeiros observados e as características individuais dos clientes.',
                                    ]}
                                />

                                <StrategicInsight
                                    title="Magnitude dos resultados estimados"
                                    paragraphs={[
                                        average != null && median != null
                                            ? `O resultado financeiro médio previsto de ${money(average)} e a mediana de ${money(median)} 
                                            permitem avaliar a magnitude e a tendência central das estimativas financeiras da carteira.`
                                            : 'A média e a mediana estão indisponíveis para a referência analisada.',

                                        average != null && median != null
                                            ? average < median
                                                ? 'A média inferior à mediana sugere que resultados de menor valor exercem influência sobre o ' +
                                                'resultado médio da carteira. A distribuição por faixas monetárias complementa essa interpretação, ' +
                                                'permitindo identificar a concentração e a magnitude das diferentes condições financeiras estimadas.'
                                                : average > median
                                                    ? 'A média superior à mediana sugere que resultados de maior valor exercem influência sobre o ' +
                                                    'resultado médio da carteira. A análise da distribuição permite compreender como essas ' +
                                                    'diferenças se manifestam entre os clientes.'
                                                    : 'A proximidade entre a média e a mediana não elimina a possibilidade de diferenças relevantes ' +
                                                    'entre os resultados individuais, tornando necessária a análise complementar da distribuição.'
                                            : 'A interpretação da magnitude depende da disponibilidade das estimativas financeiras.',
                                    ]}
                                />

                                <StrategicInsight
                                    title="Cobertura da análise preditiva"
                                    paragraphs={[
                                        population != null
                                            ? `${formatCount(total)} dos ${formatCount(population)} clientes da base possuem estimativas financeiras 
                                            disponíveis para a referência analisada. O acompanhamento da cobertura permite compreender a abrangência 
                                            da análise preditiva e identificar possíveis limitações relacionadas à disponibilidade das previsões.`
                                            : `Foram recuperadas ${formatCount(total)} previsões válidas de ${formatCount(registered)} registros. O 
                                            total de clientes da base está indisponível.`,

                                        'A cobertura representa a disponibilidade das estimativas, não a capacidade do modelo de reproduzir os ' +
                                        'resultados financeiros futuros. A avaliação do desempenho preditivo depende da comparação posterior com ' +
                                        'os resultados efetivamente observados.',
                                    ]}
                                />

                            </div>

                            <p className="forecast-reading-note">
                                As previsões constituem estimativas produzidas a partir das informações financeiras disponíveis e dos padrões
                                identificados pelo modelo de aprendizado de máquina. Os resultados devem ser utilizados como elementos
                                complementares de análise, não representando projeções de saldo bancário ou garantias de comportamento
                                financeiro futuro.
                            </p>
                        </Panel>

                    </DataState>
                </section>
            )}

            <section className="forecast-section">

                <h2 className="history-chart-heading">
                    Consulta e acompanhamento individual
                </h2>

                <p className="live-caption">
                    Análise das perspectivas financeiras individuais a partir da comparação entre o resultado financeiro
                    observado nos últimos 30 dias e a estimativa para os próximos 30 dias, subsidiando o acompanhamento
                    de possíveis mudanças nas condições financeiras do cliente.
                </p>

                <Panel
                    title="Perspectiva financeira individual"
                    className="reference-panel"
                >
                    <DataState
                        query={clients}
                        empty="Nenhum cliente disponível."
                    >
                        <select
                            className="segmentation-client-select"
                            aria-label="Selecionar cliente"
                            value={cliente?.id ?? ''}
                            onChange={event => onSelect(
                                clients.data?.find(item => String(item.id) === event.target.value,) ?? null,
                            )}
                        >
                            <option value="">Selecione um cliente</option>

                            {[...(clients.data ?? [])]
                                .sort((a, b) => a.idCliente - b.idCliente)
                                .map(item => (
                                    <option key={item.id} value={item.id}>
                                        {clientIdentifier(item.idCliente)}
                                    </option>
                                ))}
                        </select>
                    </DataState>

                    {cliente && (
                        <div className="forecast-individual">

                            <p className="live-caption">
                                Referência · {dateLabel(date)} · Relacionamento PagBank
                            </p>

                            <div className="forecast-individual-grid">

                                <div className="forecast-comparison">

                                    <h3>Resultado observado × previsto</h3>

                                    <ForecastComparisonChart
                                        observed={previous}
                                        predicted={predicted}
                                    />

                                </div>

                                <div className="forecast-individual-metrics">

                                    <DataState
                                        query={observed}
                                        empty="Resultado financeiro observado indisponível."
                                    >
                                        <KpiCard
                                            label="Resultado financeiro observado"
                                            value={money(previous)}
                                            description="Últimos 30 dias"
                                        />
                                    </DataState>

                                    <DataState
                                        query={forecast}
                                        empty="Nenhuma previsão processada para esta data."
                                    >
                                        <KpiCard
                                            label="Resultado financeiro previsto"
                                            value={money(predicted)}
                                            description="Próximos 30 dias"
                                        />
                                    </DataState>

                                    <KpiCard
                                        label="Variação financeira estimada"
                                        value={money(variation)}
                                        accent={
                                            variation == null || variation === 0
                                                ? 'neutral'
                                                : variation < 0
                                                    ? 'danger'
                                                    : 'mint'
                                        }
                                    />

                                    <KpiCard
                                        label="Perspectiva em relação ao resultado observado"
                                        value={perspective}
                                    />

                                </div>

                            </div>

                            <StrategicInsight
                                title="Leitura da perspectiva individual"
                                paragraphs={[
                                    individualReading,
                                    'A estimativa deve ser interpretada em conjunto com os demais indicadores financeiros ' +
                                    'individuais. A comparação não mede a acurácia do modelo.',
                                ]}
                            />

                            <div className="forecast-footer">

                                <span className="live-caption">
                                  {forecast.loading
                                      ? 'Consultando previsão'
                                      : predicted != null
                                          ? 'Previsão disponível'
                                          : 'Previsão indisponível'}

                                    {' · Horizonte de 30 dias'}

                                </span>

                                {forecast.data && (
                                    <ResultStatus status={forecast.data.status} />
                                )}

                                <button
                                    className="text-button"
                                    onClick={() => onClient(cliente)}
                                >
                                    Abrir ficha do cliente <Icon name="arrow" size={15} />
                                </button>

                            </div>
                        </div>
                    )}
                </Panel>
            </section>
        </div>
    );
}

export function OpportunityDetails({items,}: { items: Oportunidade[]; }) {
    const confirmed = items
        .filter(item => item.statusCriterio === 'CONFIRMADO')
        .map(item => getRecordLabel(
            opportunityLabels,
            item.categoria
        ).toLowerCase());

    return (
        <div className="client-opportunity-result">
            <ClientCriteriaTable
                commercial
                items={items.map(item => ({
                    id: String(item.id),
                    title: getRecordLabel(
                        opportunityLabels,
                        item.categoria
                    ),
                    status: item.statusCriterio,
                    details: (
                        <>
                            <p className="live-caption">
                                {periodLabel(item.periodoDias)}·
                                {' '}{originLabel(item.origemDados)} ·
                                {' '}{dateLabel(item.dataReferencia)}
                            </p>

                            <p>{item.justificativa}</p>

                            <Evidence
                                items={item.evidencias}
                                percentageFields={[
                                    'Comprometimento das entradas',
                                    'Capacidade de poupança',
                                    'Variação das entradas',
                                ]}
                            />
                        </>
                    ),
                }))}
            />

            <StrategicInsight
                title="Leitura do relacionamento"
                paragraphs={[
                    confirmed.length
                        ? `As oportunidades confirmadas estão relacionadas a: ${confirmed.join(', ')}. Esses resultados 
                        subsidiam a avaliação das possibilidades de relacionamento bancário.`
                        : 'Nenhuma oportunidade foi confirmada entre os critérios avaliados.',

                    'Os critérios indeterminados não devem ser interpretados como ausência de potencial de relacionamento.',
                ]}
            />
        </div>
    );
}

export function Opportunities({ date, onClient }: ClientSelection) {
  const clients = useQuery(api.clientes);
  const commercial = useQuery(date ? strategicApi.prioridadeComercial : null, date,);
  const profiles = useQuery(date ? strategicApi.analiseSegmentos : null, date,);
  const clientsById = new Map(clients.data?.map(item => [item.id, item]),);
  const data = commercial.data;

  const evaluated = data
      ? [...data.determinados, ...data.indeterminados]
      : [];

  const total = data ? evaluated.length : undefined;
  const determined = data?.determinados.length;

  const high = data?.determinados.filter(
      item => item.prioridade === 'ALTA',
  ).length;

  const coverage = total && determined != null
      ? determined / total * 100
      : undefined;

  const priorityLevels = [
    { key: 'ALTA', label: 'Alta' },
    { key: 'MEDIA', label: 'Média' },
    { key: 'BAIXA', label: 'Baixa' },
  ];

  const categories = [
    { key: 'CENTRALIZACAO_BANCARIA', label: 'Centralização bancária' },
    { key: 'FORMACAO_RESERVAS', label: 'Formação de reservas' },
    { key: 'CRESCIMENTO_CAPACIDADE_FINANCEIRA', label: 'Crescimento financeiro' },
  ];

  const incidence = categories.map(category => {
    const counts = {
      confirmados: 0,
      naoConfirmados: 0,
      indeterminados: 0,
      indisponiveis: 0,
    };

    evaluated.forEach(item => {
      const evidence = data?.justificativas[item.clienteId]?.find(
          value => value.startsWith(category.key + ':'),
      );

      const status = evidence?.split(':')[1]?.trim();

      if (status === 'CONFIRMADO') counts.confirmados++;
      else if (status === 'NAO_CONFIRMADO') counts.naoConfirmados++;
      else if (status === 'INDETERMINADO') counts.indeterminados++;
      else counts.indisponiveis++;
    });

    return {
      ...category,
      ...counts,
      coverage: total
          ? (counts.confirmados + counts.naoConfirmados) / total * 100
          : undefined,
    };
  });

  const leading = total
      ? Math.max(...incidence.map(item => item.confirmados))
      : 0;

  const leadingNames = incidence
      .filter(item => item.confirmados === leading)
      .map(item => item.label)
      .join(', ');

  return (
      <div className="reference-page commercial-page">

        {/* Inteligência comercial */}

        <section className="commercial-section">
          <h2 className="history-chart-heading">
            Inteligência comercial
          </h2>

          <p className="live-caption">
            Avaliação das oportunidades de relacionamento · 30 dias
          </p>

          <DataState
              query={commercial}
              empty="Nenhuma priorização comercial disponível para esta data."
          >
            <ReferenceMetrics
                className="macro-metrics commercial-metrics"
                items={[
                  {
                    label: 'Clientes avaliados',
                    value: formatCount(total),
                    note: 'População avaliada',
                  },
                  {
                    label: 'Prioridades determinadas',
                    value: formatCount(determined),
                    note: percent(coverage) + ' dos clientes avaliados',
                  },
                  {
                    label: 'Prioridade comercial alta',
                    value: formatCount(high),
                    note: percent(
                        total && high != null
                            ? high / total * 100
                            : undefined,
                    ) + ' dos clientes avaliados',
                  },
                ]}
            />

            <div className="commercial-priority-grid">

              <Panel
                  title="Prioridades identificadas"
                  subtitle={`Distribuição entre os ${formatCount(determined)} clientes com classificação determinada`}
                  className="reference-panel"
              >
                {determined ? (
                    <div className="priority-bars">
                      {priorityLevels.map(level => {
                        const count = data!.determinados.filter(
                            item => item.prioridade === level.key,
                        ).length;

                        const share = count / determined * 100;

                        return (
                            <div key={level.key}>
                              <div className="priority-bar-label">
                                <span>{level.label}</span>
                                <span>
                                  {formatCount(count)} · {percent(share)}
                                </span>
                              </div>

                              <div className="priority-bar-track">
                                <div style={{
                                  width: share + '%',
                                  backgroundColor: priorityColors[level.label],
                                }} />
                              </div>
                            </div>
                        );
                      })}
                    </div>
                ) : (
                    <p className="breakdown-empty">
                      Nenhuma prioridade determinada.
                    </p>
                )}

                <p className="commercial-note">
                  {determined && high != null
                      ? `${percent(high / determined * 100)} dos clientes com classificação determinada apresentam prioridade alta.`
                      : 'Não há classificação determinada neste recorte.'}
                </p>
              </Panel>

              <Panel
                  title="Cobertura da classificação comercial"
                  className="reference-panel"
              >
                <div className="commercial-coverage">
                  <strong>{percent(coverage)}</strong>

                  <div className="priority-bar-track">
                    <div style={{
                      width: (coverage ?? 0) + '%',
                      backgroundColor: chartColors.mint,
                    }} />
                  </div>

                  <div className="priority-bar-label">
                    <span>Classificação determinada</span>
                    <span>{formatCount(determined)}</span>
                  </div>

                  <div className="priority-bar-label">
                    <span>Classificação indeterminada</span>
                    <span>{formatCount(data?.indeterminados.length)}</span>
                  </div>
                </div>

                <p className="commercial-note">
                  A insuficiência de evidências limita a determinação da prioridade comercial, mas não impede a
                  identificação de oportunidades específicas de relacionamento.
                </p>
              </Panel>

            </div>
          </DataState>
        </section>

        {/* Oportunidades de relacionamento */}

        <section className="commercial-section">

          <h2 className="history-chart-heading">
            Oportunidades de relacionamento
          </h2>

          <p className="live-caption">
            Incidência das condições financeiras que fundamentam o potencial de relacionamento.
          </p>

          <DataState
              query={commercial}
              empty="Nenhuma avaliação comercial disponível."
          >
            <ReferenceMetrics
                className="macro-metrics commercial-metrics"
                items={incidence.map(item => ({
                  label: item.label,
                  value: formatCount(item.confirmados),
                  note: (
                      total
                          ? percent(item.confirmados / total * 100)
                          : '—'
                  ) + ' dos clientes avaliados',
                }))}
            />

          </DataState>
        </section>

        <section className="commercial-section">

          <h2 className="history-chart-heading">
            Comportamento e potencial comercial
          </h2>

          <p className="live-caption">
            Incidência das oportunidades nos diferentes perfis comportamentais.
          </p>

          <div className="commercial-analysis-grid">

            <Panel
                title="Incidência e cobertura das oportunidades"
                className="reference-panel"
            >
              <DataState
                  query={commercial}
                  empty="Nenhuma avaliação comercial disponível."
              >
              <div className="commercial-analysis-chart">
                <div className="coverage-legend">
                  {[
                    ['Confirmado', evidenceColors.confirmed],
                    ['Não confirmado', evidenceColors.notConfirmed],
                    ['Indeterminado na priorização', evidenceColors.undetermined],
                    ['Indisponível', evidenceColors.missing],
                  ].map(([label, color]) => (
                      <span key={label}>
                        <i style={{ backgroundColor: color }} />
                        {label}
                      </span>
                  ))}
                </div>

                {total ? (
                    <div className="commercial-incidence">
                      {incidence.map(item => {
                        const parts = [
                          {
                            label: 'confirmados',
                            value: item.confirmados,
                            color: evidenceColors.confirmed,
                          },
                          {
                            label: 'não confirmados',
                            value: item.naoConfirmados,
                            color: evidenceColors.notConfirmed,
                          },
                          {
                            label: 'indeterminados',
                            value: item.indeterminados,
                            color: evidenceColors.undetermined,
                          },
                          {
                            label: 'indisponíveis',
                            value: item.indisponiveis,
                            color: evidenceColors.missing,
                          },
                        ];

                        return (
                            <div key={item.key}>
                              <div className="priority-bar-label">
                                <span>{item.label}</span>
                                <span>
                                  {percent(item.confirmados / total * 100)}
                                  {' '}confirmados
                                </span>
                              </div>

                              <div className="coverage-track">
                                {parts.map(part => (
                                    <div
                                        key={part.label}
                                        title={formatCount(part.value) + ' ' + part.label}
                                        style={{
                                          width: part.value / total * 100 + '%',
                                          backgroundColor: part.color,
                                        }}
                                    />
                                ))}
                              </div>

                              <div className="commercial-counts">
                                {parts.map(part => (
                                    <span key={part.label}>
                                      {formatCount(part.value)} {part.label}
                                    </span>
                                ))}
                              </div>
                            </div>
                        );
                      })}
                    </div>
                ) : (
                    <p className="breakdown-empty">
                      Nenhum cliente avaliado.
                    </p>
                )}
              </div>

              <div className="commercial-coverage-grid">
                {incidence.map(item => (
                    <div key={item.key}>
                      <span>{item.label}</span>
                      <strong>{percent(item.coverage)}</strong>
                      <small>Cobertura da avaliação</small>
                    </div>
                ))}
              </div>

              <StrategicInsight
                  title="Leitura das oportunidades comerciais"
                  paragraphs={[
                    leading > 0
                        ? `Maior quantidade de confirmações: ${leadingNames} (${formatCount(leading)}). A comparação deve 
                        considerar a cobertura de cada critério.` : 'Não foram identificadas confirmações neste recorte. ' +
                        'Isso não implica ausência de potencial.', 'A centralização bancária exige informações consolidadas ' +
                    'e consentimento Open Finance vigente. Um mesmo cliente pode apresentar mais de uma oportunidade de relacionamento.',
                  ]}
              />

              </DataState>
            </Panel>

            <Panel
                title="Potencial comercial por segmento"
                subtitle="Segmentação de 90 dias · Oportunidades de 30 dias"
                className="reference-panel"
            >
              <DataState
                  query={profiles}
                  empty="Cruzamento comercial indisponível."
              >
                {profiles.data && (
                    <OpportunityMatrixChart data={profiles.data} />
                )}
              </DataState>
            </Panel>

          </div>
        </section>

        {/* Síntese comercial */}

        <Panel
            title="Síntese comercial da carteira"
            className="reference-panel"
        >
          <div className="strategic-synthesis">

            <StrategicInsight
                title="Potencial de relacionamento"
                paragraphs={[
                  data && total
                      ? leading > 0
                          ? `${leadingNames} apresenta a maior quantidade de confirmações, com ${formatCount(leading)} clientes. 
                          Entre os critérios avaliados, foram observadas as seguintes incidências: ${incidence.map(item =>
                              `${item.label.toLowerCase()} (${formatCount(item.confirmados)} clientes)`
                          ).join(', ')}. Esses resultados subsidiam a identificação de possibilidades de ampliação do 
                          relacionamento financeiro.` : 'Nenhuma oportunidade foi confirmada no recorte analisado. A ' +
                          'ausência de confirmações deve ser interpretada considerando a disponibilidade das evidências.'
                      : 'A avaliação das oportunidades está indisponível.',
                ]}
            />

            <StrategicInsight
                title="Disponibilidade das evidências"
                paragraphs={[
                  data && total
                      ? `A cobertura das avaliações corresponde a ${incidence.map(item =>
                          `${percent(item.coverage)} para ${item.label.toLowerCase()}`
                      ).join(', ')}. A disponibilidade de evidências deve ser considerada na comparação entre as 
                      oportunidades e na interpretação do potencial comercial da carteira.`
                      : 'A cobertura das avaliações está indisponível.',
                ]}
            />

            <StrategicInsight
                title="Relacionamento e perfil comportamental"
                paragraphs={[
                  profiles.data?.segmentos.length
                      ? `A centralização bancária apresenta confirmações em ${profiles.data.segmentos.filter(segment =>
                          (segment.oportunidades['CENTRALIZACAO_BANCARIA']?.confirmados ?? 0) > 0
                      ).length} dos ${profiles.data.segmentos.length} segmentos comportamentais apresentados. O 
                      cruzamento entre perfis e oportunidades permite compreender diferentes possibilidades de 
                      relacionamento, respeitando as particularidades financeiras de cada grupo.`
                      : 'O cruzamento entre oportunidades e perfis comportamentais está indisponível.',
                ]}
            />

            <StrategicInsight
                title="Priorização comercial"
                paragraphs={[
                  determined != null && high != null && determined > 0
                      ? `Dos ${formatCount(determined)} clientes com prioridade comercial determinada, ${formatCount(high)} 
                      apresentam prioridade alta, representando ${percent(high / determined * 100)} desse grupo. A existência 
                      de ${formatCount(data?.indeterminados.length)} classificações indeterminadas e a cobertura de 
                      ${percent(coverage)} devem ser consideradas na interpretação dos resultados para toda a população avaliada.`
                      : data ? 'Não há prioridades comerciais determinadas neste recorte. A insuficiência de evidências impede ' +
                          'conclusões abrangentes sobre a carteira.' : 'A priorização comercial está indisponível.',
                ]}
            />

          </div>

          <p className="commercial-note">
            Os resultados subsidiam a análise estratégica do relacionamento bancário, não substituindo a avaliação
            individual nem os critérios de elegibilidade para produtos e serviços financeiros.
          </p>
        </Panel>

        {/* Consulta e acompanhamento */}

        <section className="commercial-section">

          <h2 className="history-chart-heading">
            Consulta e acompanhamento
          </h2>

          <Panel
              title="Priorização do acompanhamento comercial"
              subtitle="Consulta das prioridades e evidências individuais"
              className="reference-panel"
          >
            <DataState
                query={commercial}
                empty="Nenhuma prioridade comercial para a data selecionada."
            >
              {data && (
                  <PriorityTable
                      data={data}
                      clients={clientsById}
                      onSelect={onClient}
                  />
              )}
            </DataState>
          </Panel>
        </section>
      </div>
  );
}

export function MovementComparison({entradas, saidas, showSummary = true,}: { entradas?: number | null; saidas?: number | null; showSummary?: boolean; }) {
  if (entradas == null || saidas == null) {
    return <p className="breakdown-empty">
      Movimentação financeira indisponível para este recorte.
    </p>;
  }

  const resultado = entradas - saidas;

  const comprometimento = entradas > 0 ? saidas / entradas * 100 : null;

  const margem = entradas > 0 ? resultado / entradas * 100 : null;

  const movements = [
    {
      name: 'Entradas',
      start: 0,
      end: entradas,
      value: entradas,
      color: financialColors.income,
    },
    {
      name: 'Saídas',
      start: entradas,
      end: resultado,
      value: -saidas,
      color: financialColors.expense,
    },
    {
      name: 'Resultado',
      start: 0,
      end: resultado,
      value: resultado,
      color: resultado < 0
          ? financialColors.negative
          : resultado > 0
              ? financialColors.positive
              : financialColors.neutral,
    },
  ];

  return <>

    <BaseChart
        height={380}
        option={{
            aria: {
                enabled: true
            },
            textStyle: {
                fontFamily: '"DM Sans", Arial, sans-serif',
                fontSize: chartTypography.label,
                color: chartColors.text,
            },
            tooltip: {
            trigger: 'item',
            formatter: params => {
              const item = Array.isArray(params)
                  ? params[0]
                  : params;

              const movement = movements[item.dataIndex];

              return movement
                  ? movement.name + '<br/>' + money(movement.value)
                  : '';
            },
          },

          grid: {
            top: 35,
            bottom: 25,
            left: 25,
            right: 30,
            containLabel: true,
          },

          xAxis: {
            type: 'category',
            data: movements.map(item => item.name),
            axisLabel: {
              color: chartColors.text,
              fontSize: chartTypography.axis,
              interval: 0,
              margin: 16,
            },
          },

          yAxis: {
            type: 'value',
            axisLabel: {
              color: chartColors.muted,
              fontSize: chartTypography.axis,
              formatter: value => money(Number(value), true),
            },
            splitLine: {
              lineStyle: {
                color: chartColors.grid,
                type: 'dashed',
              },
            },
          },

          series: [{
            type: 'custom',

            encode: {
              x: 0,
              y: [1, 2],
            },

            data: movements.map((item, index) => [
              index,
              item.start,
              item.end,
            ]),

            renderItem: (_params, chart) => {
              const index = Number(chart.value(0));
              const movement = movements[index];
              const start = chart.coord([index, movement.start,]);
              const end = chart.coord([index, movement.end,]);
              const width = Math.min(chart.size ? Number((chart.size([1, 0]) as number[])[0]) * 0.48 : 100, 65);
              const top = Math.min(start[1], end[1]);
              const bottom = Math.max(start[1], end[1]);
              const next = chart.coord([index + 1, movement.end,]);

              return {
                type: 'group',
                children: [
                  {
                    type: 'line',
                    invisible: index === movements.length - 1,
                    shape: {
                      x1: start[0] + width / 2,
                      y1: end[1],
                      x2: next[0] - width / 2,
                      y2: end[1],
                    },
                    style: {
                      stroke: chartColors.muted,
                      lineWidth: 1,
                      lineDash: [4, 4],
                    },
                  },
                  {
                    type: 'rect',
                    shape: {
                      x: start[0] - width / 2,
                      y: top,
                      width,
                      height: Math.max(bottom - top, 2),
                      r: 4,
                    },
                    style: {
                      fill: movement.color,
                    },
                  },
                  {
                    type: 'text',
                    style: {
                      x: start[0],
                      y: top - 14,
                      text: money(movement.value),
                      fill: chartColors.text,
                      fontFamily: '"DM Sans", Arial, sans-serif',
                      fontSize: chartTypography.value,
                      fontWeight: 600,
                      align: 'center',
                      verticalAlign: 'bottom',
                    },
                  },
                ],
              };
            },
          }],
        }}
    />

    {showSummary && <div className="financial-analysis-summary">

      <div>
        <span>Saídas em relação às entradas</span>
        <strong className={
          comprometimento != null && comprometimento > 100
              ? 'financial-negative'
              : ''
        }>
          {percent(comprometimento)}
        </strong>
      </div>

      <div>
        <span>Margem financeira</span>
        <strong className={
          margem != null && margem < 0
              ? 'financial-negative'
              : 'financial-positive'
        }>
          {percent(margem)}
        </strong>
      </div>

    </div>}

  </>;
}

export function StrategicHeading({ screen }: { screen: 'riscos' | 'segmentacao' | 'previsoes' | 'oportunidades'; }) {
  if (screen === 'riscos') {
    return <PageHeading
        eyebrow="INTELIGÊNCIA PREVENTIVA"
        title="Riscos e fraudes"
        description="Monitoramento de transações suspeitas, exposição a riscos financeiros e prioridades de acompanhamento da carteira."
    />;
  }

  if (screen === 'segmentacao') {
    return <PageHeading
        eyebrow="INTELIGÊNCIA COMERCIAL"
        title="Segmentação comportamental"
        description="Composição da carteira, perfis de comportamento financeiro e representatividade dos segmentos identificados."
    />;
  }

  if (screen === 'previsoes') {
    return <PageHeading
        eyebrow="INTELIGÊNCIA PREDITIVA"
        title="Perspectivas financeiras"
        description="Estimativas de resultados financeiros individuais para apoiar análises prospectivas."
    />;
  }

  return <PageHeading
      eyebrow="INTELIGÊNCIA COMERCIAL"
      title="Potencial comercial"
      description="Identificação de oportunidades, evidências financeiras e prioridades de relacionamento com os clientes."
  />;
}

export function Segmentation({date, cliente, onSelect, onClient,}: ClientSelection) {

  const clients = useQuery(api.clientes);
  const segmentation = useQuery(date ? strategicApi.segmentacaoCarteira : null, date);
  const profiles = useQuery(date ? strategicApi.analiseSegmentos : null, date);

  const data = segmentation.data;
  const total = data?.totalClientesProcessados;

  const coverage = data && total
      ? data.clientesSegmentados / total * 100
      : undefined;

  const segments = Object.entries(data?.distribuicaoSegmentos ?? {})
      .sort((a, b) => b[1] - a[1]);

  const distribution = data
      ? {
        ...Object.fromEntries(segments),
        ...(data.clientesSemSegmentacao > 0
            ? { 'Sem segmentação': data.clientesSemSegmentacao }
            : {}),
      }
      : undefined;

  const dominant = segments[0];

  const composition = segments.map(([name, count]) =>
      `${name}: ${formatCount(count)} clientes (${percent(total ? count / total * 100 : undefined)})`
  ).join('; ');

  const individual = useQuery(
      date && cliente ? strategicApi.segmentacao : null,
      cliente?.id ?? 0,
      date
  );

  const observed = useQuery(
      date && cliente ? api.indicadoresCliente : null,
      cliente?.id ?? 0, date, 90, 'PAGBANK'
  );

  const segmentDescriptions: Record<string, string> = {
    'Baixa movimentação financeira': 'Segmento caracterizado pelo menor volume de movimentações ' +
        'financeiras e pela menor frequência de transações.',

    'Alta atividade transacional': 'Segmento caracterizado pelo maior volume de entradas ' +
        'financeiras e pela elevada frequência de transações.',

    'Pressão financeira elevada': 'Segmento caracterizado pelo elevado volume de despesas e ' +
        'pela maior pressão sobre os recursos financeiros.',
  };

  const profileGroups = [...(profiles.data?.segmentos ?? [])]
      .sort((a, b) => b.clientes - a.clientes);

  const selectedProfile = profileGroups.find(
      item => item.segmento === individual.data?.segmento
  );

  const profileTotal = profileGroups.reduce(
      (sum, item) => sum + item.clientes, 0
  );

  const deficitGroups = profileGroups.filter(
      item => (item.indicadores.resultadoFinanceiro?.media ?? 0) < 0
  );

  const deficitClients = deficitGroups.reduce(
      (sum, item) => sum + item.clientes, 0
  );

  const resultObservations = profileGroups.reduce(
      (sum, item) =>
          sum + (item.indicadores.resultadoFinanceiro?.observacoes ?? 0),
      0
  );

  const commitmentObservations = profileGroups.reduce(
      (sum, item) =>
          sum + (item.indicadores.comprometimento?.observacoes ?? 0),
      0
  );

  const savingsObservations = profileGroups.reduce(
      (sum, item) =>
          sum + (item.indicadores.poupanca?.observacoes ?? 0),
      0
  );


  return <div className="reference-page segmentation-page">

    <h2 className="history-chart-heading">
      Perfil comportamental da carteira
    </h2>

    <p className="live-caption">
      90 dias · Relacionamento PagBank
    </p>

    <DataState
        query={segmentation}
        empty="Nenhuma segmentação disponível para a data selecionada."
    >
      <ReferenceMetrics
          className="macro-metrics segmentation-metrics"
          items={[
            {
              label: 'Clientes processados',
              value: formatCount(total),
              note: 'Carteira analisada',
            },
            {
              label: 'Clientes segmentados',
              value: formatCount(data?.clientesSegmentados),
              note: percent(coverage) + ' de cobertura',
            },
            {
              label: 'Sem segmentação',
              value: formatCount(data?.clientesSemSegmentacao),
              note: 'Sem classificação comportamental',
            },
          ]}
      />
    </DataState>

    <div className="financial-history-grid segmentation-grid">

      <Panel
          title="Composição comportamental"
          className="reference-panel"
      >
        <DataState
            query={segmentation}
            empty="Composição da carteira indisponível."
        >
          <DistributionChart
              values={distribution}
              colors={segmentationColors}
              height={420}
              showPercentLabels
          />

          <div className="classification-coverage">

            <div className="overview-movement-label">
              <span>Cobertura da segmentação</span>
              <span>{percent(coverage)}</span>
            </div>

            <div className="priority-bar-track kpi-progress">
              <div
                  style={{
                    width: `${coverage ?? 0}%`,
                    backgroundColor: chartColors.mint,
                  }}
              />
            </div>

          </div>
        </DataState>
      </Panel>

      <Panel
          title="Caracterização financeira"
          subtitle="Comparação multidimensional dos segmentos"
          className="reference-panel"
      >
        <DataState
            query={profiles}
            empty="Perfis financeiros indisponíveis."
        >
          {profiles.data &&
              <SegmentProfileChart
                  data={profiles.data}
                  view="radar"
              />
          }
        </DataState>
      </Panel>

    </div>

    <DataState
        query={segmentation}
        empty="Leitura comportamental indisponível."
    >
      <StrategicInsight
          title="Leitura dos perfis comportamentais"
          paragraphs={[
            dominant && total
                ? `A composição da carteira apresenta os seguintes agrupamentos: ${composition}.`
                : 'Não existem classificações comportamentais disponíveis neste recorte.', 'A diversidade dos perfis ' +
            'permite compreender características financeiras distintas. A segmentação descreve padrões comportamentais e ' +
            'não constitui uma classificação de risco ou prioridade comercial.',
          ]}
      />
    </DataState>

    <div className="segmentation-comparison-grid">

      <Panel
          title="Comparação financeira dos segmentos"
          subtitle="Valores médios dos indicadores financeiros"
          className="reference-panel"
      >
        <DataState
            query={profiles}
            empty="Indicadores dos segmentos indisponíveis."
        >
          {profiles.data &&
              <SegmentProfileChart
                  data={profiles.data}
                  view="table"
              />
          }
        </DataState>
      </Panel>

      <Panel
          title="Comportamento financeiro dos segmentos"
          className="reference-panel"
      >
        <DataState
            query={profiles}
            empty="Caracterização financeira indisponível."
        >
          <div className="segment-interpretations">

            {profileGroups.map(item => {

              const result = item.indicadores.resultadoFinanceiro;
              const balance = item.indicadores.saldo;

              return (
                  <div
                      key={item.segmento}
                      className="segment-interpretation"
                      style={{
                        borderLeftColor:
                            segmentationColors[item.segmento]
                            ?? chartColors.neutral,
                      }}
                  >
                    <h3>{item.segmento}</h3>

                    <p>
                      {formatCount(item.clientes)} clientes classificados.
                    </p>

                    <p>
                      {segmentDescriptions[item.segmento]}
                    </p>

                    <p>
                      {result?.media != null
                          ? `Nos últimos 90 dias, ${
                              result.media < 0
                                  ? `as despesas superaram as receitas em ${money(Math.abs(result.media))} por cliente, em média.`
                                  : result.media > 0
                                      ? `as receitas superaram as despesas em ${money(result.media)} por cliente, em média.`
                                      : 'as receitas e despesas foram equivalentes, em média.'
                          }`
                          : 'Resultado financeiro médio indisponível.'}
                    </p>

                    <p>
                      {balance?.media != null
                          ? `Na data de referência, o saldo consolidado médio ${
                              balance.media < 0
                                  ? `era negativo em ${money(Math.abs(balance.media))}.`
                                  : balance.media > 0
                                      ? `era positivo em ${money(balance.media)}.`
                                      : 'era igual a zero.'
                          }`
                          : 'Saldo consolidado médio indisponível.'}
                    </p>

                    {result?.media != null &&
                        result.observacoes < item.clientes && (
                            <p>
                              Resultado financeiro calculado com dados de
                              {' '}{formatCount(result.observacoes)} clientes.
                            </p>
                        )}

                    {balance?.media != null &&
                        balance.observacoes < item.clientes && (
                            <p>
                              Saldo consolidado calculado com dados de
                              {' '}{formatCount(balance.observacoes)} clientes.
                            </p>
                        )}

                  </div>
              );
            })}

            <p className="live-caption">
              Os segmentos representam características predominantes
              dos grupos. As médias não refletem necessariamente
              a situação financeira individual de cada cliente.
            </p>

          </div>
        </DataState>
      </Panel>

    </div>

    <h2 className="history-chart-heading">
      Aprofundamento individual
    </h2>

    <Panel
        title="Classificação comportamental do cliente"
        subtitle="Consulta individual e comparação com o segmento"
        className="reference-panel"
        action={cliente && (
            <button
                className="text-button"
                onClick={() => onClient(cliente)}
            >
              Abrir ficha <Icon name="arrow" size={15} />
            </button>
        )}
    >

      <DataState
          query={clients}
          empty="Nenhum cliente disponível."
      >
        <select
            className="segmentation-client-select"
            aria-label="Selecionar cliente por identificador"
            value={cliente?.id ?? ''}
            onChange={event =>
                onSelect(
                    clients.data?.find(
                        item => String(item.id) === event.target.value
                    ) ?? null
                )
            }
        >
          <option value="">
            Selecionar cliente por identificador
          </option>

          {(clients.data ?? []).map(item => (
              <option key={item.id} value={item.id}>
                {clientIdentifier(item.idCliente)}
              </option>
          ))}
        </select>
      </DataState>

      {cliente ? (
          <DataState
              query={individual}
              empty="Nenhuma segmentação disponível para este cliente."
          >
            {individual.data && (
                <div className="segment-individual-result">

                  <div className="live-result-heading">

                    <h3
                        style={{
                          color: segmentationColors[individual.data.segmento ?? ''] ?? chartColors.neutral,
                        }}
                    >
                      {individual.data.status === 'PROCESSADO'
                          ? individual.data.segmento || 'Indisponível'
                          : 'Sem classificação comportamental'}
                    </h3>

                    <ResultStatus status={individual.data.status} />

                  </div>

                  <p className="live-caption">
                    {clientIdentifier(cliente.idCliente)}
                    {' · '}{periodLabel(individual.data.periodoDias)}
                    {' · '}{originLabel(individual.data.origemDados)}
                    {' · '}{dateLabel(individual.data.dataReferencia)}
                  </p>

                  {individual.data.status === 'PROCESSADO' && individual.data.segmento && <>

                        <p className="live-caption">
                          O cliente pertence a um agrupamento com{` ${formatCount(selectedProfile?.clientes)} `}
                          clientes identificados na análise da carteira.
                        </p>

                        <DataState
                            query={observed}
                            empty="Indicadores financeiros individuais indisponíveis."
                        >
                          {observed.data?.status === 'PROCESSADO' ? (

                              <div className="table-scroll segment-individual-table">

                                <table>
                                  <thead>
                                  <tr>
                                    <th>Indicador</th>
                                    <th>Cliente</th>
                                    <th>Média do segmento</th>
                                  </tr>
                                  </thead>

                                  <tbody>
                                  <tr>
                                    <td>Entradas</td>
                                    <td>{money(observed.data.entradas)}</td>
                                    <td>
                                      {money(selectedProfile?.indicadores.entradas?.media)}
                                    </td>
                                  </tr>

                                  <tr>
                                    <td>Saídas</td>
                                    <td>{money(observed.data.saidas)}</td>
                                    <td>
                                      {money(selectedProfile?.indicadores.saidas?.media)}
                                    </td>
                                  </tr>

                                  <tr>
                                    <td>Resultado financeiro</td>
                                    <td>{money(observed.data.resultadoFinanceiro)}</td>
                                    <td>
                                      {money(selectedProfile?.indicadores.resultadoFinanceiro?.media)}
                                    </td>
                                  </tr>

                                  <tr>
                                    <td>Saldo consolidado</td>
                                    <td>{money(observed.data.saldoConsolidado)}</td>
                                    <td>
                                      {money(selectedProfile?.indicadores.saldo?.media)}
                                    </td>
                                  </tr>

                                  <tr>
                                    <td>Comprometimento</td>
                                    <td>{percent(observed.data.comprometimentoEntradas)}</td>
                                    <td>
                                      {percent(selectedProfile?.indicadores.comprometimento?.media)}
                                    </td>
                                  </tr>

                                  <tr>
                                    <td>Capacidade de poupança</td>
                                    <td>{percent(observed.data.capacidadePoupanca)}</td>
                                    <td>
                                      {percent(selectedProfile?.indicadores.poupanca?.media)}
                                    </td>
                                  </tr>
                                  </tbody>
                                </table>

                              </div>

                          ) : (
                              <p className="live-caption">
                                Indicadores individuais não processados.
                              </p>
                          )}
                        </DataState>

                        <p className="live-caption">
                          As diferenças em relação às médias do segmento permitem contextualizar o comportamento financeiro
                          individual, sem estabelecer uma avaliação de risco.
                        </p>

                      </>}

                </div>
            )}
          </DataState>
      ) : (
          <p className="live-caption">
            Selecione um cliente para consultar sua classificação e comparar seus indicadores financeiros com os do segmento.
          </p>
      )}

    </Panel>

    <Panel
        title="Síntese comportamental da carteira"
        className="reference-panel"
    >

      <ReferenceMetrics
          className="macro-metrics segmentation-metrics"
          items={[
            {
              label: 'Perfil predominante',
              value: dominant && total ? percent(dominant[1] / total * 100) : '—',
              note: dominant?.[0] ?? 'Indisponível',
            },
            {
              label: 'Clientes em segmentos deficitários',
              value: profileTotal && resultObservations ? percent(deficitClients / profileTotal * 100) : '—',
              note: 'Segmentos com resultado médio negativo',
            },
            {
              label: 'Cobertura da segmentação',
              value: percent(coverage),
              note: 'Clientes classificados',
            },
          ]}
      />

      <div className="strategic-synthesis">

        <StrategicInsight
            title="Composição e concentração comportamental"
            paragraphs={[
              dominant && total
                  ? `O segmento ${dominant[0].toLocaleLowerCase('pt-BR')} reúne ${formatCount(dominant[1])} clientes, 
                  representando ${percent(dominant[1] / total * 100)} da carteira processada.`
                  : 'A composição comportamental está indisponível.',

              'A distribuição entre os segmentos evidencia as diferentes características de movimentação e organização ' +
              'financeira presentes na carteira.',
            ]}
        />

        <StrategicInsight
            title="Equilíbrio financeiro dos agrupamentos"
            paragraphs={[
              profileTotal && resultObservations
                  ? `${formatCount(deficitClients)} de ${formatCount(profileTotal)} clientes pertencem a segmentos com 
                  resultado financeiro médio negativo, correspondendo a ${percent(deficitClients / profileTotal * 100)} 
                  dos clientes representados nos perfis.` : 'Indicadores de resultado financeiro indisponíveis.',

              'Esse resultado caracteriza os agrupamentos e não significa que todos os seus integrantes apresentem déficit' +
              ' financeiro individual.',
            ]}
        />

        <StrategicInsight
            title="Cobertura e representatividade dos indicadores"
            paragraphs={[
              data
                  ? `${formatCount(data.clientesSegmentados)} de ${formatCount(total)} clientes processados possuem 
                  classificação comportamental.` : 'Cobertura da segmentação indisponível.',

              profileTotal
                  ? `O comprometimento das entradas possui ${formatCount(commitmentObservations)} observações disponíveis 
                  e a capacidade de poupança possui ${formatCount(savingsObservations)}, considerando ${formatCount(profileTotal)} 
                  clientes representados nos segmentos.` : 'Cobertura dos indicadores financeiros indisponível.',

              'A cobertura da classificação não implica disponibilidade integral dos indicadores utilizados na ' +
              'caracterização financeira.',
            ]}
        />

      </div>

      <p className="live-caption">
        A segmentação fornece contexto para as análises financeiras, preventivas e comerciais, sem substituir as avaliações individuais.
      </p>

    </Panel>

  </div>;
}