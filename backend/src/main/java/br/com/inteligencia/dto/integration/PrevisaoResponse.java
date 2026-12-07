package br.com.inteligencia.dto.integration;

import java.math.BigDecimal;
import java.time.LocalDate;

public record PrevisaoResponse(
        Long clienteId,
        LocalDate dataReferencia,
        Integer horizonteDias,
        BigDecimal resultadoFinanceiroPrevisto,
        String versaoModelo
) {
}