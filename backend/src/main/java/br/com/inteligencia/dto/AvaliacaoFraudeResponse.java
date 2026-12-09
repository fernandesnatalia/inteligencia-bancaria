package br.com.inteligencia.dto;

import br.com.inteligencia.model.AvaliacaoFraude;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.StatusResultado;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AvaliacaoFraudeResponse(
        Long id,
        Long transacaoId,
        Long clienteId,
        InstituicaoFinanceira instituicaoOrigem,
        LocalDateTime dataHoraTransacao,
        StatusResultado status,
        Boolean suspeita,
        BigDecimal score,
        String motivo,
        String versaoModelo,
        LocalDateTime dataProcessamento
) {

    public static AvaliacaoFraudeResponse from(AvaliacaoFraude avaliacao) {
        return new AvaliacaoFraudeResponse(
                avaliacao.getId(),
                avaliacao.getTransacao().getId(),
                avaliacao.getTransacao().getContaBancaria().getCliente().getId(),
                avaliacao.getTransacao().getInstituicaoOrigem(),
                avaliacao.getTransacao().getDataHora(),
                avaliacao.getStatus(),
                avaliacao.getSuspeita(),
                avaliacao.getScore(),
                avaliacao.getMotivo(),
                avaliacao.getVersaoModelo(),
                avaliacao.getDataProcessamento()
        );
    }
}