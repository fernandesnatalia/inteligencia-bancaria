
import type { Historico, OrigemDados, StatusResultado } from './api';
import { ApiError, cookbookGet, get, send } from './http';

export type { StatusResultado } from './api';
export type CategoriaRisco = 'ALTO' | 'MODERADO' | 'BAIXO' | 'INDETERMINADO';
export type StatusCriterio = 'CONFIRMADO' | 'NAO_CONFIRMADO' | 'INDETERMINADO';
export type TipoOportunidade =
  | 'ORGANIZACAO_FINANCEIRA'
  | 'CENTRALIZACAO_BANCARIA'
  | 'CRESCIMENTO_CAPACIDADE_FINANCEIRA'
  | 'FORMACAO_RESERVAS'
  | 'ACOMPANHAMENTO_PREVENTIVO';

interface RecorteProcessado {
  dataReferencia: string;
  periodoDias: number;
  origemDados: OrigemDados;
  status: StatusResultado;
}

interface Segmentacao extends RecorteProcessado {
  segmento: string | null;
  cluster: number | null;
}

interface SegmentacaoCarteira {
  totalClientesProcessados: number;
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
  instituicaoOrigem: string;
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

async function verificar<T>(resultado: Promise<T>, rota: string, valido: (dados: T) => boolean): Promise<T> {
  const dados = await resultado;
  if (!valido(dados)) throw new ApiError('Dados incompatíveis com o contrato esperado para ' + rota + '.', 200);
  return dados;
}

export interface SegmentMetric {
  media: number | null;
  observacoes: number;
}

export interface OpportunityCriterion {
  confirmados: number;
  naoConfirmados: number;
  indeterminados: number;
  indisponiveis: number;
}

export interface SegmentProfile {
  segmento: string;
  clientes: number;
  indicadores: Record<string, SegmentMetric>;
  oportunidades: Record<string, OpportunityCriterion>;
}

export interface SegmentAnalysis {
  dataReferencia: string;
  periodoSegmentacao: number;
  periodoOportunidades: number;
  segmentos: SegmentProfile[];
}

export interface PortfolioExposure {
  clienteId: number;
  comprometimento: number | null;
  resultadoFinanceiro: number | null;
}

export interface PortfolioForecast {
  clienteId: number;
  resultadoPrevisto: number;
}

export interface PortfolioAnalysis {
  dataReferencia: string;
  periodoDias: number;
  horizonteDias: number;
  origemDados: OrigemDados;
  registrosIndicadores: number;
  registrosPrevisoes: number;
  exposicoes: PortfolioExposure[];
  previsoes: PortfolioForecast[];
}

export const strategicApi = {
  analiseCarteira: (dataReferencia: string) =>
      get<PortfolioAnalysis>(
          '/carteira/analise-financeira',
          { dataReferencia }
      ),
  analiseSegmentos: (dataReferencia: string) =>
      get<SegmentAnalysis>(
          '/segmentacao/analise-segmentos',
          { dataReferencia }
      ),
  segmentacao: (id: number, dataReferencia: string) => {
    const parametros = { dataReferencia, periodoDias: '90', origemDados: 'PAGBANK' };
    return verificar(
      cookbookGet<Segmentacao>('/clientes/' + id + '/segmento', parametros, '/clientes/' + id + '/segmentacao'),
      'segmentação', (dados) => !!dados && 'segmento' in Object(dados) && typeof dados.status === 'string',
    );
  },
  segmentacaoCarteira: (dataReferencia: string) =>
    get<SegmentacaoCarteira>('/inteligencia-clientes/carteira', { dataReferencia }),
  avaliacoes: (dataReferencia: string) => get<AvaliacaoEstrategica[]>('/avaliacoes/clientes', { dataReferencia }),
  alertasFraude: (inicio: string, fim: string) => verificar(
    cookbookGet<AlertaFraude[]>('/riscos', { inicio, fim }, '/riscos/transacionais'),
    'alertas de fraude', (dados) => Array.isArray(dados) && dados.every((item) => typeof item?.transacaoId === 'number'),
  ),
  riscoFinanceiro: (id: number, dataReferencia: string) => verificar(
    cookbookGet<RiscoFinanceiro>('/riscos', { dataReferencia, clienteId: String(id) }, '/clientes/' + id + '/risco', { dataReferencia }),
    'risco financeiro', (dados) => typeof dados?.classificacao === 'string' && Array.isArray(dados.evidencias),
  ),
  previsao: (id: number, dataReferencia: string) =>
    get<Previsao>('/clientes/' + id + '/previsao', { dataReferencia, periodoDias: '30', origemDados: 'PAGBANK' }),
  oportunidades: (id: number, dataReferencia: string) => verificar(
    cookbookGet<Oportunidade[]>('/oportunidades', { dataReferencia, clienteId: String(id) }, '/clientes/' + id + '/oportunidades', { dataReferencia }),
    'oportunidades do cliente', (dados) => Array.isArray(dados) && dados.every((item) => typeof item?.statusCriterio === 'string' && Array.isArray(item.evidencias)),
  ),
  prioridadePreventiva: (dataReferencia: string) => get<Priorizacao>('/prioridades/preventiva', { dataReferencia }),
  prioridadeComercial: (dataReferencia: string) => verificar(
    cookbookGet<Priorizacao>('/oportunidades', { dataReferencia }, '/prioridades/comercial'),
    'prioridade comercial', (dados) => Array.isArray(dados?.determinados) && Array.isArray(dados.indeterminados) && !!dados.justificativas,
  ),
  processarEstrategia: (historico: Historico) =>
    send<ProcessamentoEstrategico>('POST', '/processamento/estrategico', historico),
};
