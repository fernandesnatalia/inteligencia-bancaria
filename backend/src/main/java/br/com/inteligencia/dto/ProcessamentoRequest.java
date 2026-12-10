package br.com.inteligencia.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record ProcessamentoRequest(
        @NotNull LocalDate dataReferencia,
        @NotNull Integer periodoDias,
        LocalDate inicioHistoricoDisponivel,
        LocalDate fimHistoricoDisponivel
) {
}
