import { get, send } from './http';

export type OrigemDados = 'PAGBANK' | 'CONSOLIDADA';
export type Periodo = 30 | 90 | 180;
export type InstituicaoFinanceira = 'PAGBANK' | 'BANCO2' | 'BANCO3' | 'BANCO4';
export type StatusResultado = 'PROCESSADO' | 'DADOS_INSUFICIENTES' | 'NAO_AVALIADO' | 'FALHA';
export type Perfil = 'ADMINISTRADOR' | 'ANALISTA_DE_RISCOS' | 'ANALISTA_DE_NEGOCIOS' | 'GESTOR_ESTRATEGICO';

export interface Cliente {
  id: number;
  idCliente: number;
  nome: string;
  idade: number | null;
  openFinance: boolean;
  possuiInvestimentos: boolean;
}

export interface Conta {
  id: number;
  clienteId: number;
  numeroConta: string;
  instituicaoFinanceira: InstituicaoFinanceira;
  tipoConta: string;
}

export interface Transacao {
  id: number;
  idTransacao: number;
  contaBancariaId: number;
  instituicaoOrigem: InstituicaoFinanceira;
  dataHora: string;
  contaOrigem: string | null;
  contaDestino: string | null;
  tipoTransacao: string;
  modalidade: string;
  categoria: string;
  direcao: 'ENTRADA' | 'SAIDA';
  valor: number;
  saldoAntes: number | null;
  saldoDepois: number | null;
  transferenciaMesmoTitular: boolean;
  destinoNovo: string | null;
  idadeContaDestinoDias: number | null;
  transacoes24h: number | null;
}

export interface Indicadores {
  dataReferencia: string;
  periodoDias: number;
  origemDados: OrigemDados;
  dataProcessamento: string | null;
  entradas: number | null;
  saidas: number | null;
  resultadoFinanceiro: number | null;
  saldoConsolidado: number | null;
  saldoMedio: number | null;
  comprometimentoEntradas: number | null;
  variacaoEntradas: number | null;
  variacaoSaidas: number | null;
  capacidadePoupanca: number | null;
  ticketMedio: number | null;
  frequenciaTransacional: number | null;
  distribuicaoDespesas: Record<string, number> | null;
  distribuicaoRecursosInstituicao: Record<string, number> | null;
  frequenciaRecebimentosRecorrentes: number | null;
  coeficienteVariacaoRecebimentos: number | null;
  totalPagamentosParcelas: number | null;
  comprometimentoParcelas: number | null;
}

export interface IndicadoresCliente extends Indicadores {
  clienteId: number;
  status: StatusResultado;
}

export interface IndicadoresCarteira extends Indicadores {
  clientesProcessados: number;
}

export interface Historico {
  dataReferencia: string;
  inicioHistoricoDisponivel: string;
  fimHistoricoDisponivel: string;
}

export interface Processamento {
  clientesProcessados: number;
  indicadoresAtualizados: number;
  dataReferencia: string;
  periodoDias: Periodo;
}

interface LoginResponse {
  token: string;
  tipoToken: string;
  expiraEmSegundos: number;
}

export const authenticationRequired = true;

export const api = {
  login: (usuario: string, senha: string) => send<LoginResponse>('POST', '/auth/login', { usuario, senha }),

  clientes: () => get<Cliente[]>('/clientes'),

  cliente: (id: number) => get<Cliente>('/clientes/' + id),

  contas: (id: number) => get<Conta[]>('/clientes/' + id + '/contas'),

  transacoes: (id: number, inicio?: string, fim?: string) => {
    const parametros: Record<string, string> = {};

    if (inicio) parametros.inicio = inicio;
    if (fim) parametros.fim = fim;

    return get<Transacao[]>('/clientes/' + id + '/transacoes', parametros,);
  },

  consentimento: (id: number, openFinance: boolean) =>
    send<Cliente>('PATCH', '/clientes/' + id + '/consentimento', { openFinance }),

  indicadoresCliente: (id: number, dataReferencia: string, periodo: Periodo, origemDados: OrigemDados) =>
    get<IndicadoresCliente>('/clientes/' + id + '/indicadores', { dataReferencia, periodoDias: String(periodo), origemDados }),

  carteira: (dataReferencia: string, periodo: Periodo, origemDados: OrigemDados) =>
    get<IndicadoresCarteira>('/carteira/indicadores', { dataReferencia, periodoDias: String(periodo), origemDados }),

  importar: () => send<{ registrosProcessados: number }>('POST', '/importacoes'),

  processar: (historico: Historico, periodoDias: Periodo) =>
    send<Processamento>('POST', '/processamento', { ...historico, periodoDias }),

  conversar: (conversaId: string, mensagem: string, dataReferencia: string, clienteId?: number) =>
    send<{ resposta: string }>('POST', '/chat', { conversaId, mensagem, dataReferencia, clienteId }),
};

export function localDateToday() {
  const today = new Date();
  return new Date(today.getTime() - today.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

export function initialReferenceDate() {
  const configured = import.meta.env.VITE_DATA_REFERENCIA;
  if (/^\d{4}-\d{2}-\d{2}$/.test(configured ?? '')) {
    const date = new Date(configured + 'T00:00:00Z');
    if (Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === configured) return configured;
  }
  return localDateToday();
}

export function inicioDoPeriodo(fim: string, dias: number) {
  const inicio = new Date(fim + 'T00:00:00Z');
  inicio.setUTCDate(inicio.getUTCDate() - dias + 1);
  return inicio.toISOString().slice(0, 10);
}

export function perfilDoToken(token: string): Perfil | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { perfil } = JSON.parse(atob(payload));
    if (perfil === 'ADMINISTRADOR' || perfil === 'ANALISTA_DE_RISCOS'
      || perfil === 'ANALISTA_DE_NEGOCIOS' || perfil === 'GESTOR_ESTRATEGICO') return perfil;
  } catch {
    return null;
  }
  return null;
}
