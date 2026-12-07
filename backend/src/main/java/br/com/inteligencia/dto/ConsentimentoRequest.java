package br.com.inteligencia.dto;

import jakarta.validation.constraints.NotNull;

public record ConsentimentoRequest(
        @NotNull(message = "O consentimento Open Finance deve ser informado.")
        Boolean openFinance
) {
}