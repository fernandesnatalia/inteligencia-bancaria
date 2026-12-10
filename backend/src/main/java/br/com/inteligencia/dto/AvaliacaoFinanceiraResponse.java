package br.com.inteligencia.dto;

import br.com.inteligencia.model.AvaliacaoFinanceira;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.StatusResultado;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record AvaliacaoFinanceiraResponse(
        Long id,
        Long clienteId,
        LocalDate dataReferencia,
        Integer periodoDias,
        OrigemDados origemDados,
        StatusResultado status,
        String classificacao,
        List<String> evidencias,
        LocalDateTime dataProcessamento
) {
    public static AvaliacaoFinanceiraResponse from(AvaliacaoFinanceira avaliacao) {
        return new AvaliacaoFinanceiraResponse(
                avaliacao.getId(),
                avaliacao.getCliente().getId(),
                avaliacao.getDataReferencia(),
                avaliacao.getPeriodoDias(),
                avaliacao.getOrigemDados(),
                avaliacao.getStatus(),
                avaliacao.getClassificacao(),
                List.copyOf(avaliacao.getEvidencias()),
                avaliacao.getDataProcessamento()
        );
    }
}