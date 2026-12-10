package br.com.inteligencia.dto.integration;

import br.com.inteligencia.dto.IndicadorFinanceiroResponse;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

public record IndicadoresResponse(
        Long clienteId,
        LocalDate dataReferencia,
        Integer periodoDias,
        BigDecimal entradas,
        BigDecimal saidas,
        BigDecimal resultadoFinanceiro,
        BigDecimal saldoConsolidado,
        BigDecimal saldoMedio,
        BigDecimal comprometimentoEntradas,
        BigDecimal variacaoEntradas,
        BigDecimal variacaoSaidas,
        BigDecimal capacidadePoupanca,
        BigDecimal ticketMedio,
        Integer frequenciaTransacional,
        Map<String, BigDecimal> distribuicaoDespesas,
        Map<String, BigDecimal> distribuicaoRecursosInstituicao,
        BigDecimal frequenciaRecebimentosRecorrentes,
        BigDecimal coeficienteVariacaoRecebimentos,
        BigDecimal totalPagamentosParcelas,
        BigDecimal comprometimentoParcelas
) {

    public static IndicadoresResponse from(IndicadorFinanceiroResponse indicador) {
        return new IndicadoresResponse(
                indicador.clienteId(),
                indicador.dataReferencia(),
                indicador.periodoDias(),
                indicador.entradas(),
                indicador.saidas(),
                indicador.resultadoFinanceiro(),
                indicador.saldoConsolidado(),
                indicador.saldoMedio(),
                indicador.comprometimentoEntradas(),
                indicador.variacaoEntradas(),
                indicador.variacaoSaidas(),
                indicador.capacidadePoupanca(),
                indicador.ticketMedio(),
                indicador.frequenciaTransacional(),
                indicador.distribuicaoDespesas(),
                indicador.distribuicaoRecursosInstituicao(),
                indicador.frequenciaRecebimentosRecorrentes(),
                indicador.coeficienteVariacaoRecebimentos(),
                indicador.totalPagamentosParcelas(),
                indicador.comprometimentoParcelas()
        );
    }
}