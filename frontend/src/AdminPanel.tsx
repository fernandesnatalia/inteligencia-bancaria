import { useState, type FormEvent } from 'react';
import { api, type Historico, type Periodo, type Processamento } from './api';
import { apiMessage } from './http';
import { strategicApi, type ProcessamentoEstrategico } from './strategicApi';
import { dateLabel, formatCount } from './StrategicPanels';
import { ApiNotice, Panel } from './ui';

export function AdminPanel({ period, onProcess }: {
  period: Periodo;
  onProcess: (date: string, period?: Periodo) => void;
}) {
  const [pending, setPending] = useState<'import' | 'indicators' | 'strategy' | null>(null);
  const [failure, setFailure] = useState('');
  const [imported, setImported] = useState<number | null>(null);
  const [summary, setSummary] = useState<Processamento | ProcessamentoEstrategico | null>(null);

  const [historico, setHistorico] = useState<Historico>({
    dataReferencia: '2026-11-30',
    inicioHistoricoDisponivel: '2026-01-01',
    fimHistoricoDisponivel: '2026-12-31',
  });

  const [periodo, setPeriodo] = useState(period);
  const { dataReferencia, inicioHistoricoDisponivel, fimHistoricoDisponivel } = historico;

  async function importar() {
    if (pending) return;
    setFailure('');
    setImported(null);
    setPending('import');
    try {
      const result = await api.importar();
      setImported(result.registrosProcessados);
    } catch (error) {
      setFailure(apiMessage(error));
    } finally {
      setPending(null);
    }
  }

  async function processar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const mode = submitter?.value === 'strategy' ? 'strategy' : 'indicators';
    setFailure('');
    setSummary(null);
    setPending(mode);
    try {
      const result = mode === 'strategy'
        ? await strategicApi.processarEstrategia(historico)
        : await api.processar(historico, periodo);
      setSummary(result);
      onProcess(result.dataReferencia, 'periodoDias' in result ? result.periodoDias : periodo);
    } catch (error) {
      setFailure(apiMessage(error));
    } finally {
      setPending(null);
    }
  }

  return <div className="live-page">
    {failure && <ApiNotice>{failure}</ApiNotice>}
    <Panel title="Base sintética" subtitle="Importe os clientes, contas e transações do arquivo configurado no Java.">
      <button className="button button-secondary" disabled={!!pending} onClick={importar}>
        {pending === 'import' ? 'Importando…' : 'Importar base sintética'}
      </button>
      {imported != null && <p className="live-caption" role="status">{formatCount(imported)} registros processados na importação.</p>}
    </Panel>
    <Panel title="Processamento da carteira" subtitle="Informe as datas disponíveis na base. Os painéis leem os resultados persistidos.">
      <form onSubmit={processar} className="live-admin-form">
        <div className="live-controls">
          <label className="filter-control"><span>Início do histórico</span>
            <input type="date" required max={fimHistoricoDisponivel || undefined} value={inicioHistoricoDisponivel}
              onChange={(event) => setHistorico({ ...historico, inicioHistoricoDisponivel: event.target.value })} />
          </label>
          <label className="filter-control"><span>Fim do histórico</span>
            <input type="date" required min={inicioHistoricoDisponivel || undefined} value={fimHistoricoDisponivel}
              onChange={(event) => setHistorico({ ...historico, fimHistoricoDisponivel: event.target.value })} />
          </label>
          <label className="filter-control"><span>Data de referência</span>
            <input type="date" required min={inicioHistoricoDisponivel || undefined} max={fimHistoricoDisponivel || undefined} value={dataReferencia}
              onChange={(event) => setHistorico({ ...historico, dataReferencia: event.target.value })} />
          </label>
          <label className="filter-control"><span>Período dos indicadores</span>
            <select aria-label="Período dos indicadores" value={periodo} onChange={(event) => setPeriodo(Number(event.target.value) as Periodo)}>
              {[30, 90, 180].map((days) => <option key={days} value={days}>{days} dias</option>)}
            </select>
          </label>
        </div>
        <div className="live-actions">
          <button className="button button-primary" disabled={!!pending} value="indicators">
            {pending === 'indicators' ? 'Processando indicadores…' : 'Processar indicadores'}
          </button>
          <button className="button button-secondary" disabled={!!pending} value="strategy">
            {pending === 'strategy' ? 'Processando carteira…' : 'Processar estratégia'}
          </button>
        </div>
        <p className="live-caption">O processamento estratégico usa os recortes definidos no Java para riscos, segmentos, previsões e oportunidades.</p>
      </form>
      {summary && <div className="live-result" role="status">
        <strong>Processamento de {dateLabel(summary.dataReferencia)} concluído</strong>
        <dl className="live-facts live-facts-grid">
          <div><dt>Clientes</dt><dd>{formatCount(summary.clientesProcessados)}</dd></div>
          <div><dt>Indicadores atualizados</dt><dd>{formatCount(summary.indicadoresAtualizados)}</dd></div>
          {'transacoesProcessadas' in summary && <>
            <div><dt>Transações avaliadas</dt><dd>{formatCount(summary.transacoesProcessadas)}</dd></div>
            <div><dt>Segmentações processadas</dt><dd>{formatCount(summary.segmentacoesProcessadas)}</dd></div>
            <div><dt>Previsões processadas</dt><dd>{formatCount(summary.previsoesProcessadas)}</dd></div>
            <div><dt>Avaliações financeiras</dt><dd>{formatCount(summary.avaliacoesFinanceirasProcessadas)}</dd></div>
            <div><dt>Oportunidades avaliadas</dt><dd>{formatCount(summary.oportunidadesProcessadas)}</dd></div>
          </>}
        </dl>
      </div>}
    </Panel>
  </div>;
}