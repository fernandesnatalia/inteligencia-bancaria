package br.com.inteligencia.dto.integration;

import java.math.BigDecimal;

public record FraudeResponse(
        Long transacaoId,
        Boolean suspeita,
        BigDecimal score,
        String versaoModelo,
        String status,
        String motivo
) {
}
