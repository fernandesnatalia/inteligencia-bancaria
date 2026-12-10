package br.com.inteligencia.dto;

import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.PrevisaoFinanceira;
import br.com.inteligencia.model.StatusResultado;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record PrevisaoFinanceiraResponse(
        Long id,
        Long clienteId,
        LocalDate dataReferencia,
        Integer periodoDias,
        OrigemDados origemDados,
        StatusResultado status,
        Integer horizonteDias,
        BigDecimal resultadoFinanceiroPrevisto,
        String versaoModelo,
        LocalDateTime dataProcessamento
) {

    public static PrevisaoFinanceiraResponse from(PrevisaoFinanceira previsao) {
        return new PrevisaoFinanceiraResponse(
                previsao.getId(),
                previsao.getCliente().getId(),
                previsao.getDataReferencia(),
                previsao.getPeriodoDias(),
                previsao.getOrigemDados(),
                previsao.getStatus(),
                previsao.getHorizonteDias(),
                previsao.getResultadoFinanceiroPrevisto(),
                previsao.getVersaoModelo(),
                previsao.getDataProcessamento()
        );
    }
}