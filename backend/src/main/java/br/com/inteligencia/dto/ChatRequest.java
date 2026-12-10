package br.com.inteligencia.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

public record ChatRequest(
        @NotBlank(message = "O identificador da conversa é obrigatório.")
        String conversaId,

        @NotBlank(message = "A mensagem é obrigatória.")
        String mensagem,

        @Positive(message = "O identificador do cliente deve ser positivo.")
        Long clienteId,

        LocalDate dataReferencia
) {
}