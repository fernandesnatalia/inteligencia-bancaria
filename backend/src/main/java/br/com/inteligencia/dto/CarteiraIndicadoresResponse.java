package br.com.inteligencia.dto;

import br.com.inteligencia.model.OrigemDados;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

public record CarteiraIndicadoresResponse(
        LocalDate dataReferencia,
        Integer periodoDias,
        OrigemDados origemDados,
        LocalDateTime dataProcessamento,
        Integer clientesProcessados,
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
