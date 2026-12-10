import type { Cliente, Indicadores, OrigemDados, Periodo } from './api';

export type StatusResultado = NonNullable<Indicadores['status']>;
export type CategoriaRisco = 'ALTO' | 'MODERADO' | 'BAIXO' | 'INDETERMINADO';
export type StatusCriterio = 'CONFIRMADO' | 'NAO_CONFIRMADO' | 'INDETERMINADO';
export type TipoOportunidade =
  | 'ORGANIZACAO_FINANCEIRA'
  | 'CENTRALIZACAO_BANCARIA'
  | 'CRESCIMENTO_CAPACIDADE_FINANCEIRA'
  | 'FORMACAO_RESERVAS'
  | 'ACOMPANHAMENTO_PREVENTIVO';

type RecorteProcessado = Pick<Indicadores, 'dataReferencia' | 'periodoDias' | 'origemDados'> & {
  status: StatusResultado;
};

interface SegmentacaoCarteira {
  clientesSegmentados: number;
  clientesSemSegmentacao: number;
  distribuicaoSegmentos: Record<string, number>;
}

interface AvaliacaoEstrategica {
  clienteId: number;
  risco: CategoriaRisco | null;
  oportunidades: TipoOportunidade[];
}

interface AlertaFraude {
  id: number;
  transacaoId: number;
  clienteId: number;
  dataHoraTransacao: string;
  score: number | null;
  motivo: string | null;
}

interface RiscoFinanceiro extends RecorteProcessado {
  classificacao: CategoriaRisco;
  evidencias: string[];
}

interface Previsao extends RecorteProcessado {
  horizonteDias: number;
  resultadoFinanceiroPrevisto: number | null;
  versaoModelo: string | null;
  dataProcessamento: string | null;
}

export interface Oportunidade extends RecorteProcessado {
  id: number;
  categoria: TipoOportunidade;
  statusCriterio: StatusCriterio;
  justificativa: string;
  evidencias: string[];
}

interface ItemPrioridade {
  clienteId: number;
  prioridade: 'ALTA' | 'MEDIA' | 'BAIXA' | 'INDETERMINADA';
  evidenciasConfirmadas: number;
}

export interface Priorizacao {
  determinados: ItemPrioridade[];
  indeterminados: ItemPrioridade[];
  justificativas: Record<number, string[]>;
}

export interface CarteiraReferencia {
  dataReferencia: string | null;
  inicioHistoricoDisponivel: string | null;
  fimHistoricoDisponivel: string | null;
}

interface SolicitarProcessamento {
  dataReferencia: string;
  inicioHistoricoDisponivel: string;
  fimHistoricoDisponivel: string;
}

export interface ProcessamentoEstrategico {
  dataReferencia: string;
  clientesProcessados: number;
  indicadoresAtualizados: number;
  transacoesProcessadas: number;
  segmentacoesProcessadas: number;
  previsoesProcessadas: number;
  avaliacoesFinanceirasProcessadas: number;
  oportunidadesProcessadas: number;
}

const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '');

async function solicitar<T>(rota: string, parametros?: Record<string, string>, opcoes?: RequestInit): Promise<T> {
  const consulta = parametros ? `?${new URLSearchParams(parametros)}` : '';
  const resposta = await fetch(`${apiBase}/api${rota}${consulta}`, opcoes);
  if (!resposta.ok) {
    const erro: { message?: string } | null = await resposta.json().catch(() => null);
    throw new Error(erro?.message || `Falha na requisição à API (HTTP ${resposta.status}).`);
  }
  if (!resposta.headers.get('content-type')?.includes('application/json')) {
    throw new Error('A API respondeu em um formato inesperado.');
  }
  return resposta.json();
}

export const strategicApi = {
  clientes: () => solicitar<Cliente[]>('/clientes'),
  carteira: (dataReferencia: string, periodo: Periodo, origemDados: OrigemDados) =>
    solicitar<Indicadores>('/carteira/indicadores', { dataReferencia, periodoDias: String(periodo), origemDados }),
  segmentacaoCarteira: (dataReferencia: string) =>
    solicitar<SegmentacaoCarteira>('/customer-intelligence/carteira', { dataReferencia }),
  avaliacoes: (dataReferencia: string) => solicitar<AvaliacaoEstrategica[]>('/avaliacoes/clientes', { dataReferencia }),
  alertasFraude: (inicio: string, fim: string) => solicitar<AlertaFraude[]>('/riscos/transacionais', { inicio, fim }),
  riscoFinanceiro: (id: number, dataReferencia: string) =>
    solicitar<RiscoFinanceiro>(`/clientes/${id}/risco`, { dataReferencia }),
  previsao: (id: number, dataReferencia: string, origemDados: OrigemDados) =>
    solicitar<Previsao>(`/clientes/${id}/previsao`, { dataReferencia, origemDados }),
  oportunidades: (id: number, dataReferencia: string) =>
    solicitar<Oportunidade[]>(`/clientes/${id}/oportunidades`, { dataReferencia }),
  prioridadePreventiva: (dataReferencia: string) => solicitar<Priorizacao>('/prioridades/preventiva', { dataReferencia }),
  prioridadeComercial: (dataReferencia: string) => solicitar<Priorizacao>('/prioridades/comercial', { dataReferencia }),
  referencia: () => solicitar<CarteiraReferencia>('/carteira/referencia'),
  importar: () => solicitar<{ registrosProcessados: number }>('/importacoes', undefined, { method: 'POST' }),
  processarEstrategia: (recorte: SolicitarProcessamento) =>
    solicitar<ProcessamentoEstrategico>('/processamento/estrategico', undefined, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(recorte),
    }),
};

export function inicioDoPeriodo(fim: string, dias: number): string {
  const inicio = new Date(`${fim}T00:00:00Z`);
  inicio.setUTCDate(inicio.getUTCDate() - dias + 1);
  return inicio.toISOString().slice(0, 10);
}
