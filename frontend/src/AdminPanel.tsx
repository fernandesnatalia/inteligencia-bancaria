import { useState, type FormEvent } from 'react';
import { strategicApi, type CarteiraReferencia, type ProcessamentoEstrategico } from './strategicApi';
import { dateLabel, formatCount } from './StrategicPanels';
import { ApiNotice, Panel } from './ui';

export function AdminPanel({ reference, error, onImport, onProcess }: {
  reference: CarteiraReferencia | null;
  error: string;
  onImport: (reference: CarteiraReferencia) => void;
  onProcess: (date: string) => void;
}) {
  const [pending, setPending] = useState<'import' | 'process' | null>(null);
  const [failure, setFailure] = useState('');
  const [imported, setImported] = useState<number | null>(null);
  const [summary, setSummary] = useState<ProcessamentoEstrategico | null>(null);
  const [dates, setDates] = useState<{ date?: string; start?: string; end?: string }>({});
  const start = dates.start ?? reference?.inicioHistoricoDisponivel ?? '';
  const end = dates.end ?? reference?.fimHistoricoDisponivel ?? '';
  const date = dates.date ?? reference?.fimHistoricoDisponivel ?? '';

  async function importar() {
    setFailure('');
    setPending('import');
    try {
      const result = await strategicApi.importar();
      setImported(result.registrosProcessados);
      onImport(await strategicApi.referencia());
    } catch (reason) {
      setFailure((reason as Error).message);
    } finally {
      setPending(null);
    }
  }

  async function processar(event: FormEvent) {
    event.preventDefault();
    if (!start || !end || !date || pending) return;
    setFailure('');
    setSummary(null);
    setPending('process');
    try {
      const result = await strategicApi.processarEstrategia({
        dataReferencia: date,
        inicioHistoricoDisponivel: start,
        fimHistoricoDisponivel: end,
      });
      setSummary(result);
      onProcess(result.dataReferencia);
    } catch (reason) {
      setFailure((reason as Error).message);
    } finally {
      setPending(null);
    }
  }

  return <div className="live-page">
    {error && <ApiNotice>{error}</ApiNotice>}
    {failure && <ApiNotice>{failure}</ApiNotice>}
    <Panel title="Base sintética" subtitle="Importe os clientes, contas e transações do arquivo configurado no backend.">
      <button className="button button-secondary" disabled={!!pending} onClick={importar}>
        {pending === 'import' ? 'Importando…' : 'Importar base sintética'}
      </button>
      {imported != null && <p className="live-caption" role="status">{formatCount(imported)} registros processados na importação.</p>}
      {reference?.inicioHistoricoDisponivel && reference.fimHistoricoDisponivel && <p className="live-caption">
        Histórico de {dateLabel(reference.inicioHistoricoDisponivel)} a {dateLabel(reference.fimHistoricoDisponivel)}.
      </p>}
    </Panel>
    <Panel title="Processamento estratégico" subtitle="Calcule os indicadores, riscos, segmentos, previsões e oportunidades usados pelos painéis.">
      <form onSubmit={processar} className="live-admin-form">
        <div className="live-controls">
          <label className="filter-control"><span>Início do histórico</span>
            <input type="date" required value={start} onChange={(event) => setDates({ ...dates, start: event.target.value })} />
          </label>
          <label className="filter-control"><span>Fim do histórico</span>
            <input type="date" required min={start} value={end} onChange={(event) => setDates({ ...dates, end: event.target.value })} />
          </label>
          <label className="filter-control"><span>Data de referência</span>
            <input type="date" required min={start} max={end} value={date} onChange={(event) => setDates({ ...dates, date: event.target.value })} />
          </label>
        </div>
        <button className="button button-primary" disabled={!!pending || !reference?.inicioHistoricoDisponivel}>
          {pending === 'process' ? 'Processando carteira…' : 'Processar carteira'}
        </button>
      </form>
      {summary && <div className="live-result" role="status">
        <strong>Processamento de {dateLabel(summary.dataReferencia)} concluído</strong>
        <dl className="live-facts live-facts-grid">
          <div><dt>Clientes</dt><dd>{formatCount(summary.clientesProcessados)}</dd></div>
          <div><dt>Indicadores atualizados</dt><dd>{formatCount(summary.indicadoresAtualizados)}</dd></div>
          <div><dt>Transações avaliadas</dt><dd>{formatCount(summary.transacoesProcessadas)}</dd></div>
          <div><dt>Segmentações processadas</dt><dd>{formatCount(summary.segmentacoesProcessadas)}</dd></div>
          <div><dt>Previsões processadas</dt><dd>{formatCount(summary.previsoesProcessadas)}</dd></div>
          <div><dt>Avaliações financeiras</dt><dd>{formatCount(summary.avaliacoesFinanceirasProcessadas)}</dd></div>
          <div><dt>Oportunidades avaliadas</dt><dd>{formatCount(summary.oportunidadesProcessadas)}</dd></div>
        </dl>
      </div>}
    </Panel>
  </div>;
}
