package br.com.inteligencia.dto;

import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record ProcessamentoEstrategicoRequest(
        @NotNull LocalDate dataReferencia,
        @NotNull LocalDate inicioHistoricoDisponivel,
        @NotNull LocalDate fimHistoricoDisponivel
) {
}