package br.com.inteligencia.dto;

import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.StatusResultado;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

public record IndicadorFinanceiroResponse(
        Long clienteId,
        LocalDate dataReferencia,
        Integer periodoDias,
        OrigemDados origemDados,
        LocalDateTime dataProcessamento,
        StatusResultado status,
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
    public static IndicadorFinanceiroResponse from(IndicadorFinanceiro indicador) {
        return new IndicadorFinanceiroResponse(
                indicador.getCliente().getId(),
                indicador.getDataReferencia(),
                indicador.getPeriodoDias(),
                indicador.getOrigemDados(),
                indicador.getDataProcessamento(),
                indicador.getStatus(),
                indicador.getEntradas(),
                indicador.getSaidas(),
                indicador.getResultadoFinanceiro(),
                indicador.getSaldoConsolidado(),
                indicador.getSaldoMedio(),
                indicador.getComprometimentoEntradas(),
                indicador.getVariacaoEntradas(),
                indicador.getVariacaoSaidas(),
                indicador.getCapacidadePoupanca(),
                indicador.getTicketMedio(),
                indicador.getFrequenciaTransacional(),
                new HashMap<>(indicador.getDistribuicaoDespesas()),
                new HashMap<>(indicador.getDistribuicaoRecursosInstituicao()),
                indicador.getFrequenciaRecebimentosRecorrentes(),
                indicador.getCoeficienteVariacaoRecebimentos(),
                indicador.getTotalPagamentosParcelas(),
                indicador.getComprometimentoParcelas()
        );
    }
}
