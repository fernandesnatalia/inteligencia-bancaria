package br.com.inteligencia.dto.integration;

import java.time.LocalDate;

public record HistoricoIndicadoresRequest(
        LocalDate dataReferencia,
        Integer periodoDias,
        IndicadoresResponse indicadores
) {
}