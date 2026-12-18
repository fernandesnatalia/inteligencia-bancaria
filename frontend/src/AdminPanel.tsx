import { useState, type FormEvent } from 'react';
import { api, type Historico, type Periodo, type Processamento } from './api';
import { apiMessage } from './http';
import { strategicApi, type ProcessamentoEstrategico } from './strategicApi';
import { dateLabel, formatCount } from './StrategicPanels';
import { ApiNotice, Panel, Icon, EmptyState } from './ui';

export function AdminPanel({ period, onProcess }: {
  period: Periodo;
  onProcess: (date: string, period?: Periodo) => void;
}) {
  const [pending, setPending] = useState<'import' | 'indicators' | 'strategy' | null>(null);
  const [failure, setFailure] = useState('');
  const [imported, setImported] = useState<number | null>(null);
  const [summary, setSummary] = useState<Processamento | ProcessamentoEstrategico | null>(null);

  const [historico, setHistorico] = useState<Historico>({
    dataReferencia: '2026-12-13',
    inicioHistoricoDisponivel: '2026-01-01',
    fimHistoricoDisponivel: '2026-12-31',
  });

  const [periodo, setPeriodo] = useState(period);
  const { dataReferencia, inicioHistoricoDisponivel, fimHistoricoDisponivel } = historico;

  async function importar() {
    if (pending) return;
    setFailure('');
    setImported(null);
    setSummary(null);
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
    setImported(null);
    setPending(mode);
    try {
      const result = mode === 'strategy'
        ? await strategicApi.processarEstrategia(historico)
        : await api.processar(historico, periodo);
      setSummary(result);
      onProcess(result.dataReferencia, 'periodoDias' in result ? result.periodoDias : undefined);
    } catch (error) {
      setFailure(apiMessage(error));
    } finally {
      setPending(null);
    }
  }

  return (
      <div className="live-page admin-page">

        {failure && <ApiNotice>{failure}</ApiNotice>}

        <section className="panel admin-protection">
          <div className="admin-protection-heading">
            <Icon name="shield" size={22} />

            <div>
              <h3>Proteção do ambiente público</h3>
              <span>Proteção das operações administrativas</span>
            </div>
          </div>

          <p className="live-caption">
            No modo de demonstração, as operações de importação
            e processamento são protegidas para preservar a
            integridade dos dados compartilhados. As funcionalidades
            de consulta permanecem disponíveis conforme as
            permissões de acesso.
          </p>
        </section>

        <h3 className="admin-section-title">
          Gestão da base de dados
        </h3>

        <Panel
            title="Importação da base sintética"
            subtitle="Clientes, contas e movimentações financeiras"
        >
          <p className="live-caption">
            Importa os registros da base sintética configurada
            para a plataforma, disponibilizando as informações
            necessárias à execução dos processos analíticos.
          </p>

          <div className="admin-import-action">
            <button
                className="assistant-access-button"
                disabled={!!pending}
                onClick={importar}
            >
              <Icon name="bank" size={17} />
              {pending === 'import'
                  ? 'Importando…'
                  : 'Importar base de dados'}
            </button>
          </div>
        </Panel>

        <h3 className="admin-section-title">
          Processamento da carteira
        </h3>

        <Panel title="Configuração do recorte temporal">
          <form onSubmit={processar} className="live-admin-form">

            <p className="live-caption">
              Informe o intervalo do histórico disponível e a
              data de referência para a execução dos processos.
            </p>

            <div className="admin-date-controls">

              <label className="filter-control">
                <span>Início do histórico</span>

                <input
                    type="date"
                    required
                    disabled={!!pending}
                    max={fimHistoricoDisponivel || undefined}
                    value={inicioHistoricoDisponivel}
                    onChange={event => setHistorico({
                      ...historico,
                      inicioHistoricoDisponivel: event.target.value
                    })}
                />
              </label>

              <label className="filter-control">
                <span>Fim do histórico</span>

                <input
                    type="date"
                    required
                    disabled={!!pending}
                    min={inicioHistoricoDisponivel || undefined}
                    value={fimHistoricoDisponivel}
                    onChange={event => setHistorico({
                      ...historico,
                      fimHistoricoDisponivel: event.target.value
                    })}
                />
              </label>

              <label className="filter-control">
                <span>Data de referência</span>

                <input
                    type="date"
                    required
                    disabled={!!pending}
                    min={inicioHistoricoDisponivel || undefined}
                    max={fimHistoricoDisponivel || undefined}
                    value={dataReferencia}
                    onChange={event => setHistorico({
                      ...historico,
                      dataReferencia: event.target.value
                    })}
                />
              </label>

            </div>

            <div className="admin-processing-grid">

              <section className="admin-processing-card">
                <h3>
                  <Icon name="chart" size={19} />
                  Indicadores financeiros
                </h3>

                <p className="live-caption">
                  Atualiza os indicadores de movimentação,
                  saldo, comprometimento financeiro e demais
                  informações do período selecionado.
                </p>

                <label className="filter-control">
                  <span>Período dos indicadores</span>

                  <select
                      aria-label="Período dos indicadores"
                      value={periodo}
                      disabled={!!pending}
                      onChange={event =>
                          setPeriodo(Number(event.target.value) as Periodo)
                      }
                  >
                    {[0, 30, 90, 180].map(days => (
                        <option key={days} value={days}>
                          {days === 0
                              ? 'Histórico integral'
                              : `${days} dias`}
                        </option>
                    ))}
                  </select>
                </label>

                <button
                    className="assistant-access-button"
                    type="submit"
                    value="indicators"
                    disabled={!!pending}
                >
                  <Icon name="refresh" size={16} />

                  {pending === 'indicators'
                      ? 'Processando indicadores…'
                      : 'Processar indicadores'}
                </button>
              </section>

              <section className="admin-processing-card">
                <h3>
                  <Icon name="grid" size={19} />
                  Processamento estratégico
                </h3>

                <p className="live-caption">
                  Executa os processos analíticos integrados
                  da carteira, respeitando os recortes temporais
                  definidos para cada funcionalidade.
                </p>

                <div className="admin-strategy-items">
                  {[
                    'Riscos e fraudes',
                    'Segmentação comportamental',
                    'Oportunidades comerciais',
                    'Perspectivas financeiras'
                  ].map(item => (
                      <span key={item}>
                      <Icon name="check" size={15} />
                        {item}
                    </span>
                  ))}
                </div>

                <button
                    className="assistant-access-button"
                    type="submit"
                    value="strategy"
                    disabled={!!pending}
                >
                  <Icon name="refresh" size={16} />

                  {pending === 'strategy'
                      ? 'Processando carteira…'
                      : 'Processar estratégia'}
                </button>
              </section>

            </div>

            <p className="live-caption">
              Os resultados processados são persistidos e
              disponibilizados nas respectivas telas analíticas.
            </p>

          </form>
        </Panel>

        <h3 className="admin-section-title">
          Resultado da execução
        </h3>

        <section className="panel admin-result">

          {pending && (
              <EmptyState
                  title="Operação em andamento"
                  detail="Aguarde a conclusão do processamento."
              />
          )}

          {!pending && !failure &&
              imported === null && summary === null && (
                  <EmptyState
                      title="Nenhuma operação executada nesta sessão"
                      detail="Os resultados da importação ou do processamento serão apresentados após a conclusão da operação."
                  />
              )}

          {!pending && failure && (
              <EmptyState
                  title="Operação não confirmada"
                  detail="Consulte a mensagem apresentada acima antes de executar uma nova operação."
              />
          )}

          {!pending && imported !== null && (
              <div className="live-result" role="status">
                <h3>Importação concluída</h3>

                <dl className="live-facts live-facts-grid">
                  <div>
                    <dt>Registros processados</dt>
                    <dd>{formatCount(imported)}</dd>
                  </div>
                </dl>
              </div>
          )}

          {!pending && summary && (
              <div className="live-result" role="status">
                <h3>
                  Processamento de {dateLabel(summary.dataReferencia)}
                  {' '}concluído
                </h3>

                <dl className="live-facts live-facts-grid">
                  <div>
                    <dt>Clientes processados</dt>
                    <dd>{formatCount(summary.clientesProcessados)}</dd>
                  </div>

                  <div>
                    <dt>Indicadores atualizados</dt>
                    <dd>{formatCount(summary.indicadoresAtualizados)}</dd>
                  </div>

                  {'transacoesProcessadas' in summary && (
                      <>
                        <div>
                          <dt>Transações avaliadas</dt>
                          <dd>{formatCount(summary.transacoesProcessadas)}</dd>
                        </div>

                        <div>
                          <dt>Segmentações processadas</dt>
                          <dd>{formatCount(summary.segmentacoesProcessadas)}</dd>
                        </div>

                        <div>
                          <dt>Previsões processadas</dt>
                          <dd>{formatCount(summary.previsoesProcessadas)}</dd>
                        </div>

                        <div>
                          <dt>Avaliações financeiras</dt>
                          <dd>
                            {formatCount(summary.avaliacoesFinanceirasProcessadas)}
                          </dd>
                        </div>

                        <div>
                          <dt>Oportunidades avaliadas</dt>
                          <dd>{formatCount(summary.oportunidadesProcessadas)}</dd>
                        </div>
                      </>
                  )}
                </dl>
              </div>
          )}

        </section>

        <div className="financial-history-section">
          <div className="strategic-insight">
            <h3>
              <Icon name="lightbulb" size={18} />
              Orientações operacionais
            </h3>

            <p>
              A disponibilidade do histórico financeiro influencia
              a abrangência dos resultados analíticos. Recortes com
              informações insuficientes podem resultar em avaliações
              indeterminadas ou indicadores indisponíveis.
            </p>

            <p>
              As operações administrativas devem ser realizadas em
              ambiente autorizado, preservando a consistência das
              informações disponibilizadas aos demais profissionais.
            </p>
          </div>
        </div>

      </div>
  );
}