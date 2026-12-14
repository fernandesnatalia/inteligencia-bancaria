import type {Historico, OrigemDados, StatusResultado, IndicadoresCliente,} from './api';
import { ApiError, get, send } from './http';

export type { StatusResultado } from './api';

export type CategoriaRisco =
    | 'ALTO'
    | 'MODERADO'
    | 'BAIXO'
    | 'INDETERMINADO';

export type StatusCriterio =
    | 'CONFIRMADO'
    | 'NAO_CONFIRMADO'
    | 'INDETERMINADO';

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

export interface Segmentacao extends RecorteProcessado {
  id: number;
  clienteId: number;
  cluster: number | null;
  segmento: string | null;
  versaoModelo: string | null;
  dataProcessamento: string | null;
}

export interface SegmentacaoCarteira {
  dataReferencia: string;
  periodoDias: number;
  origemDados: OrigemDados;
  totalClientesProcessados: number;
  clientesSegmentados: number;
  clientesSemSegmentacao: number;
  distribuicaoSegmentos: Record<string, number>;
}

export interface AvaliacaoEstrategica {
  clienteId: number;
  risco: CategoriaRisco | null;
  segmento: string | null;
  oportunidades: TipoOportunidade[];
}

export interface AlertaFraude {
  id: number;
  transacaoId: number;
  clienteId: number;
  instituicaoOrigem: string;
  dataHoraTransacao: string;
  status: StatusResultado;
  suspeita: boolean | null;
  score: number | null;
  motivo: string | null;
  versaoModelo: string | null;
  dataProcessamento: string | null;
}

export interface RiscoFinanceiro extends RecorteProcessado {
  id: number;
  clienteId: number;
  classificacao: string;
  evidencias: string[];
  dataProcessamento: string | null;
}

export interface Previsao extends RecorteProcessado {
  id: number;
  clienteId: number;
  horizonteDias: number;
  resultadoFinanceiroPrevisto: number | null;
  versaoModelo: string | null;
  dataProcessamento: string | null;
}

export interface Oportunidade extends RecorteProcessado {
  id: number;
  clienteId: number;
  categoria: string;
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
  dataReferencia: string;
  periodoDias: number;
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

export interface InteligenciaCliente {
  clienteId: number;
  segmentacao: Segmentacao;
  indicadores: IndicadoresCliente;
}

async function verificar<T>(resultado: Promise<T>, rota: string, valido: (dados: T) => boolean,): Promise<T> {
  const dados = await resultado;

  if (!valido(dados)) {
    throw new ApiError('Dados incompatíveis com o contrato esperado para ' + rota + '.', 200,);
  }

  return dados;
}

function parametrosNaRota(rota: string, parametros: Record<string, string>,): string {
  return rota + '?' + new URLSearchParams(parametros).toString();
}

export const strategicApi = {
  // Análise consolidada da carteira
  analiseCarteira: (dataReferencia: string) =>
      get<PortfolioAnalysis>('/carteira/analise-financeira', { dataReferencia },),

  // Análise consolidada dos segmentos
  analiseSegmentos: (dataReferencia: string) =>
      get<SegmentAnalysis>('/segmentacao/analise-segmentos', { dataReferencia },),

  // Segmentação individual
  segmentacao: (id: number, dataReferencia: string, periodoDias = 90, origemDados: OrigemDados = 'PAGBANK',) =>
      verificar(
          get<Segmentacao>('/clientes/' + id + '/segmentacao', {
            dataReferencia, periodoDias: String(periodoDias), origemDados },),
          'segmentação', (dados) =>
              !!dados && typeof dados.status === 'string' && typeof dados.clienteId === 'number',),

  processarSegmentacao: (id: number, dataReferencia: string, periodoDias = 90, origemDados: OrigemDados = 'PAGBANK',) =>
      send<Segmentacao>('POST',
          parametrosNaRota(
              '/clientes/' + id + '/segmentacao', {dataReferencia, periodoDias: String(periodoDias), origemDados,},
              ),),

  // Caracterização consolidada da carteira
  segmentacaoCarteira: (dataReferencia: string) =>
      get<SegmentacaoCarteira>('/inteligencia-clientes/carteira', { dataReferencia },),

  // Caracterização individual do cliente
  inteligenciaCliente: (id: number, dataReferencia: string) =>
      get<InteligenciaCliente>('/inteligencia-clientes/clientes/' + id, { dataReferencia },),

  // Características dos segmentos
  segmentos: () =>
      get<Record<string, string>>('/inteligencia-clientes/segmentos',),

  // Avaliações estratégicas com filtros opcionais
  avaliacoes: (
      dataReferencia: string,
      filtros?: { risco?: CategoriaRisco; segmento?: string; oportunidade?: TipoOportunidade; },
  ) => {
    const parametros: Record<string, string> = { dataReferencia };

    if (filtros?.risco) parametros.risco = filtros.risco;
    if (filtros?.segmento) parametros.segmento = filtros.segmento;
    if (filtros?.oportunidade) parametros.oportunidade = filtros.oportunidade;

    return get<AvaliacaoEstrategica[]>('/avaliacoes/clientes', parametros,);
  },

  // Alertas de risco transacional
  alertasFraude: (inicio: string, fim: string) =>
      verificar(get<AlertaFraude[]>('/riscos/transacionais', { inicio, fim },),
          'alertas de fraude', (dados) =>
              Array.isArray(dados) && dados.every((item) => typeof item?.transacaoId === 'number',),),

  // Avaliação de risco financeiro individual
  riscoFinanceiro: (id: number, dataReferencia: string) =>
      get<RiscoFinanceiro>('/clientes/' + id + '/risco', { dataReferencia },),

  processarRiscoFinanceiro: (id: number, dataReferencia: string,) =>
      send<RiscoFinanceiro>('POST', parametrosNaRota('/clientes/' + id + '/risco', { dataReferencia },),),

  // Previsão financeira individual
  previsao: (id: number, dataReferencia: string, periodoDias = 30, origemDados: OrigemDados = 'PAGBANK',) =>
      get<Previsao>('/clientes/' + id + '/previsao', {dataReferencia, periodoDias: String(periodoDias), origemDados,},),

  processarPrevisao: (id: number, dataReferencia: string, periodoDias = 30, origemDados: OrigemDados = 'PAGBANK',) =>
      send<Previsao>('POST',
          parametrosNaRota('/clientes/' + id + '/previsao', {dataReferencia, periodoDias: String(periodoDias), origemDados,},),),

  // Oportunidades individuais
  oportunidades: (id: number, dataReferencia: string) =>
      verificar(
          get<Oportunidade[]>(
              '/clientes/' + id + '/oportunidades',
              { dataReferencia },
          ),
          'oportunidades do cliente',
          (dados) =>
              Array.isArray(dados) &&
              dados.every(
                  (item) =>
                      typeof item?.statusCriterio === 'string' &&
                      Array.isArray(item.evidencias),
              ),
      ),

  processarOportunidades: (id: number, dataReferencia: string,) =>
      send<Oportunidade[]>('POST', parametrosNaRota('/clientes/' + id + '/oportunidades', { dataReferencia },),),

  // Priorização estratégica
  prioridadePreventiva: (dataReferencia: string) =>
      get<Priorizacao>('/prioridades/preventiva', { dataReferencia },),

  prioridadeComercial: (dataReferencia: string) =>
      get<Priorizacao>('/prioridades/comercial', { dataReferencia },),

  // Avaliação de fraude individual
  processarFraude: (transacaoId: number) =>
      send<AlertaFraude>('POST', '/transacoes/' + transacaoId + '/fraude',),

  consultarFraude: (transacaoId: number) =>
      get<AlertaFraude>('/transacoes/' + transacaoId + '/fraude',),

  // Processamento estratégico da carteira
  processarEstrategia: (historico: Historico) =>
      send<ProcessamentoEstrategico>('POST', '/processamento/estrategico', historico,),
};
