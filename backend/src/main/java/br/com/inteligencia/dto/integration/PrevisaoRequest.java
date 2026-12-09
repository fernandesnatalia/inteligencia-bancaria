package br.com.inteligencia.dto.integration;

import java.time.LocalDate;

public record PrevisaoRequest(
        Long clienteId,
        LocalDate dataReferencia,
        Integer periodoDias,
        IndicadoresResponse indicadores
) {
}