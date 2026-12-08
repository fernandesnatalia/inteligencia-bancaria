package br.com.inteligencia.dto;

import java.time.LocalDate;

public record ProcessamentoResponse(
        int clientesProcessados,
        int indicadoresAtualizados,
        LocalDate dataReferencia,
        Integer periodoDias
) {
}
