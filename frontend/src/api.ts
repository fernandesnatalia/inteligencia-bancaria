export type OrigemDados = 'PAGBANK' | 'CONSOLIDADA';
export type Periodo = 30 | 90 | 180;
export type InstituicaoFinanceira = 'PAGBANK' | 'BANCO2' | 'BANCO3' | 'BANCO4';

// Contratos preservados para que o adaptador HTTP futuro não exija mudanças nas telas.
export interface Cliente { id: number; idCliente: number; nome: string; idade: number; openFinance: boolean; possuiInvestimentos: boolean }
export interface Transacao {
  id: number; idTransacao: number; contaBancariaId: number; instituicaoOrigem: InstituicaoFinanceira; dataHora: string;
  contaOrigem: string; contaDestino: string; tipoTransacao: string; modalidade: string; categoria: string;
  direcao: 'ENTRADA' | 'SAIDA'; valor: number; saldoAntes: number; saldoDepois: number; transferenciaMesmoTitular: boolean;
  destinoNovo?: string; idadeContaDestinoDias?: number; transacoes24h?: number;
}
export interface Indicadores {
  clienteId?: number; dataReferencia: string; periodoDias: number; origemDados: OrigemDados; dataProcessamento?: string;
  status?: 'PROCESSADO' | 'DADOS_INSUFICIENTES' | 'NAO_AVALIADO' | 'FALHA'; clientesProcessados?: number;
  entradas?: number | null; saidas?: number | null; resultadoFinanceiro?: number | null; saldoConsolidado?: number | null;
  saldoMedio?: number | null; comprometimentoEntradas?: number | null; variacaoEntradas?: number | null;
  variacaoSaidas?: number | null; capacidadePoupanca?: number | null; ticketMedio?: number | null;
  frequenciaTransacional?: number | null; distribuicaoDespesas?: Record<string, number> | null;
  distribuicaoRecursosInstituicao?: Record<string, number> | null; frequenciaRecebimentosRecorrentes?: number | null;
  coeficienteVariacaoRecebimentos?: number | null; totalPagamentosParcelas?: number | null; comprometimentoParcelas?: number | null;
}

/**
 * Fonte de demonstração estática, criada manualmente para compor a interface; não
 * deriva do CSV financeiro nem representa saídas calculadas pelos serviços analíticos.
 * Tipos e assinaturas representam os contratos planejados da API; troque a
 * implementação deste objeto por HTTP quando as rotas estiverem disponíveis.
 * Nenhuma chamada de rede é feita pelo frontend atual.
 */
export const DATA_SOURCE = 'static-demo' as const;

const clientes: Cliente[] = [
  { id: 1, idCliente: 1001, nome: 'Marina Costa', idade: 32, openFinance: true, possuiInvestimentos: true },
  { id: 2, idCliente: 1002, nome: 'Rafael Mendes', idade: 41, openFinance: false, possuiInvestimentos: false },
  { id: 3, idCliente: 1003, nome: 'Ana Beatriz Lima', idade: 28, openFinance: true, possuiInvestimentos: true },
  { id: 4, idCliente: 1004, nome: 'Camila Oliveira', idade: 36, openFinance: true, possuiInvestimentos: false },
  { id: 5, idCliente: 1005, nome: 'Lucas Ferreira', idade: 45, openFinance: false, possuiInvestimentos: true },
  { id: 6, idCliente: 1006, nome: 'Isabela Santos', idade: 30, openFinance: true, possuiInvestimentos: true },
];

const contasPorCliente: Record<number, Record<string, unknown>[]> = {
  1: [{ id: 11, clienteId: 1, instituicaoFinanceira: 'PAGBANK', numeroConta: '•••• 4821', tipoConta: 'corrente' }, { id: 12, clienteId: 1, instituicaoFinanceira: 'BANCO2', numeroConta: '•••• 1904', tipoConta: 'poupanca' }],
  2: [{ id: 21, clienteId: 2, instituicaoFinanceira: 'PAGBANK', numeroConta: '•••• 7730', tipoConta: 'corrente' }],
  3: [{ id: 31, clienteId: 3, instituicaoFinanceira: 'PAGBANK', numeroConta: '•••• 2648', tipoConta: 'corrente' }, { id: 32, clienteId: 3, instituicaoFinanceira: 'BANCO3', numeroConta: '•••• 0951', tipoConta: 'poupanca' }],
  4: [{ id: 41, clienteId: 4, instituicaoFinanceira: 'PAGBANK', numeroConta: '•••• 6312', tipoConta: 'corrente' }, { id: 42, clienteId: 4, instituicaoFinanceira: 'BANCO2', numeroConta: '•••• 7083', tipoConta: 'poupanca' }, { id: 43, clienteId: 4, instituicaoFinanceira: 'BANCO4', numeroConta: '•••• 1526', tipoConta: 'corrente' }],
  5: [{ id: 51, clienteId: 5, instituicaoFinanceira: 'PAGBANK', numeroConta: '•••• 3487', tipoConta: 'corrente' }],
  6: [{ id: 61, clienteId: 6, instituicaoFinanceira: 'PAGBANK', numeroConta: '•••• 8205', tipoConta: 'corrente' }, { id: 62, clienteId: 6, instituicaoFinanceira: 'BANCO3', numeroConta: '•••• 4470', tipoConta: 'poupanca' }],
};

const resumoPorCliente: { entradas: number; saidas: number; saldo: number; despesas: Record<string, number> }[] = [
  { entradas: 11450, saidas: 8240, saldo: 15870, despesas: { Moradia: 34, Alimentação: 26, Transporte: 16, Saúde: 12, Outros: 12 } },
  { entradas: 8750, saidas: 7910, saldo: 6380, despesas: { Moradia: 42, Transporte: 23, Alimentação: 21, Outros: 14 } },
  { entradas: 13800, saidas: 7650, saldo: 22840, despesas: { Moradia: 28, Alimentação: 22, Investimentos: 20, Saúde: 14, Outros: 16 } },
  { entradas: 16200, saidas: 11940, saldo: 29450, despesas: { Moradia: 31, Alimentação: 24, Educação: 16, Transporte: 13, Outros: 16 } },
  { entradas: 18600, saidas: 15100, saldo: 18740, despesas: { Moradia: 36, Transporte: 24, Alimentação: 19, Parcelas: 12, Outros: 9 } },
  { entradas: 12100, saidas: 7820, saldo: 19480, despesas: { Moradia: 30, Educação: 25, Alimentação: 19, Saúde: 12, Outros: 14 } },
];

const descricaoTransacoes = [
  { tipo: 'Pix recebido', modalidade: 'Pix', categoria: 'Salário', direcao: 'ENTRADA' as const, contraparte: 'Empresa Alfa', valor: 6850, mesmoTitular: false },
  { tipo: 'Compra no débito', modalidade: 'Cartão', categoria: 'Alimentação', direcao: 'SAIDA' as const, contraparte: 'Mercado Central', valor: 438.7, mesmoTitular: false },
  { tipo: 'Transferência entre contas', modalidade: 'TED', categoria: 'Transferências', direcao: 'SAIDA' as const, contraparte: 'Reserva pessoal', valor: 1200, mesmoTitular: true },
  { tipo: 'Pagamento de conta', modalidade: 'Débito automático', categoria: 'Moradia', direcao: 'SAIDA' as const, contraparte: 'Energia Sul', valor: 286.4, mesmoTitular: false },
];
const transacoes: Transacao[] = clientes.flatMap((cliente) => descricaoTransacoes.map((item, index) => ({
  id: cliente.id * 100 + index + 1, idTransacao: 5000 + cliente.id * 10 + index,
  contaBancariaId: cliente.id * 10 + (cliente.openFinance && index === 2 ? 2 : 1),
  instituicaoOrigem: cliente.openFinance && index === 2 ? 'BANCO2' : 'PAGBANK',
  dataHora: `2026-12-${String(8 - index).padStart(2, '0')}T${String(9 + index).padStart(2, '0')}:15:00`,
  contaOrigem: item.direcao === 'ENTRADA' ? item.contraparte : cliente.nome,
  contaDestino: item.direcao === 'ENTRADA' ? cliente.nome : item.contraparte,
  tipoTransacao: item.tipo, modalidade: item.modalidade, categoria: item.categoria, direcao: item.direcao,
  valor: Math.round(item.valor * (0.82 + cliente.id * 0.055)), saldoAntes: 6500 + cliente.id * 500,
  saldoDepois: 6500 + cliente.id * 500 + (item.direcao === 'ENTRADA' ? item.valor : -item.valor),
  transferenciaMesmoTitular: item.mesmoTitular, destinoNovo: index === 0 ? 'sim' : 'nao',
  idadeContaDestinoDias: index === 0 ? 12 : 480, transacoes24h: index === 0 ? 4 : 1,
})));

function calcularIndicadores(dataReferencia: string, periodoDias: Periodo, origemDados: OrigemDados, clienteId?: number): Indicadores {
  const indices = clienteId ? [clienteId - 1] : clientes.map((_, index) => index);
  const fatorPeriodo = periodoDias === 30 ? 1 : periodoDias === 90 ? 2.7 : 5.1;
  const fatorOrigem = origemDados === 'CONSOLIDADA' ? 1.18 : 1;
  const linhas = indices.map((index) => resumoPorCliente[index]).filter(Boolean);
  const entradasBase = linhas.reduce((total, item) => total + item.entradas, 0);
  const saidasBase = linhas.reduce((total, item) => total + item.saidas, 0);
  const entradas = Math.round(entradasBase * fatorPeriodo * fatorOrigem);
  const saidas = Math.round(saidasBase * fatorPeriodo * fatorOrigem);
  const despesas: Record<string, number> = clienteId ? linhas[0].despesas : { Moradia: 34, Alimentação: 23, Transporte: 17, Educação: 11, Saúde: 8, Outros: 7 };
  const saldo = linhas.reduce((total, item) => total + item.saldo, 0) * (origemDados === 'CONSOLIDADA' ? 1.12 : 1);
  return {
    clienteId, dataReferencia, periodoDias, origemDados, dataProcessamento: `${dataReferencia}T12:00:00`, status: 'PROCESSADO',
    clientesProcessados: indices.length, entradas, saidas, resultadoFinanceiro: entradas - saidas,
    saldoConsolidado: Math.round(saldo), saldoMedio: Math.round(saldo * 0.91),
    comprometimentoEntradas: Number((saidas / entradas * 100).toFixed(1)), variacaoEntradas: 8.6, variacaoSaidas: 4.2,
    capacidadePoupanca: Number(((entradas - saidas) / entradas * 100).toFixed(1)), ticketMedio: clienteId ? 342.5 : 426,
    frequenciaTransacional: clienteId ? 18.4 : 19.2, distribuicaoDespesas: despesas,
    distribuicaoRecursosInstituicao: origemDados === 'CONSOLIDADA' ? { PagBank: 58, 'Banco Aurora': 22, 'Banco Horizonte': 14, Outros: 6 } : { PagBank: 100 },
    frequenciaRecebimentosRecorrentes: clienteId ? 100 : 91, coeficienteVariacaoRecebimentos: clienteId ? 8.2 : 11.4,
    totalPagamentosParcelas: Math.round(1260 * fatorPeriodo), comprometimentoParcelas: clienteId ? 5.3 : 7.3,
  };
}

export const api = {
  clientes: async () => structuredClone(clientes),
  cliente: async (id: number) => {
    const found = clientes.find((item) => item.id === id);
    if (!found) throw new Error('Cliente não encontrado na base demonstrativa.');
    return structuredClone(found);
  },
  contas: async (id: number) => structuredClone(contasPorCliente[id] || []),
  transacoes: async (id: number, inicio?: string, fim?: string) => structuredClone(transacoes
    .filter((item) => Math.floor(item.contaBancariaId / 10) === id)
    .filter((item) => !inicio || item.dataHora.slice(0, 10) >= inicio)
    .filter((item) => !fim || item.dataHora.slice(0, 10) <= fim)
    .sort((a, b) => b.dataHora.localeCompare(a.dataHora))),
  indicadoresCliente: async (id: number, data: string, periodo: Periodo, origem: OrigemDados) => calcularIndicadores(data, periodo, origem, id),
  carteira: async (data: string, periodo: Periodo, origem: OrigemDados) => calcularIndicadores(data, periodo, origem),
  importar: async () => ({ registrosProcessados: clientes.length + transacoes.length }),
  processar: async (_data: string, _periodo: Periodo) => ({ clientesProcessados: clientes.length, indicadoresAtualizados: clientes.length }),
};

export function localDateToday(): string {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}
