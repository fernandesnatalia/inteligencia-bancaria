package br.com.inteligencia.dto.integration;

import java.time.LocalDate;

public record SegmentoResponse(
        Long clienteId,
        LocalDate dataReferencia,
        Integer periodoDias,
        Integer cluster,
        String segmento,
        String versaoModelo
) {
}