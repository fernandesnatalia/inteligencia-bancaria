package br.com.inteligencia.dto;

import java.time.LocalDate;

public record ProcessamentoResponse(
        LocalDate dataReferencia,
        int clientesProcessados,
        int resultadosPersistidos
) {
}