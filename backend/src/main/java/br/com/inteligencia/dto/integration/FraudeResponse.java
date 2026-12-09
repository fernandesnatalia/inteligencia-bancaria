package br.com.inteligencia.dto.integration;

import java.math.BigDecimal;

public record FraudeResponse(
        Long transacaoId,
        String status,
        Boolean suspeita,
        BigDecimal score,
        String motivo,
        String versaoModelo
) {
}
