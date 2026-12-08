package br.com.inteligencia.dto.integration;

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
}