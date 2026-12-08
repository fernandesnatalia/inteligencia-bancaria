package br.com.inteligencia.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record ProcessamentoRequest(
        @NotNull(message = "A data de referência é obrigatória.")
        LocalDate dataReferencia
) {
}