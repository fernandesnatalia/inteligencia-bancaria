package br.com.inteligencia.dto.integration;

import java.time.LocalDate;
import java.util.List;

public record PrevisaoRequest(
        Long clienteId,
        LocalDate dataReferencia,
        List<HistoricoIndicadoresRequest> historicoIndicadores
) {
}