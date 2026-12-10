package br.com.inteligencia.dto.integration;

import br.com.inteligencia.model.Transacao;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record FraudeRequest(
        Long transacaoId,
        LocalDateTime dataHora,
        Integer idadeCliente,
        String tipoConta,
        String tipoTransacao,
        String modalidade,
        String categoria,
        BigDecimal valor,
        BigDecimal saldoAntes,
        BigDecimal saldoDepois,
        String destinoNovo,
        Integer idadeContaDestinoDias,
        Integer transacoes24h
) {

    public static FraudeRequest from(Transacao transacao) {
        return new FraudeRequest(
                transacao.getId(),
                transacao.getDataHora(),
                transacao.getContaBancaria().getCliente().getIdade(),
                transacao.getContaBancaria().getTipoConta(),
                transacao.getTipoTransacao(),
                transacao.getModalidade(),
                transacao.getCategoria(),
                transacao.getValor(),
                transacao.getSaldoAntes(),
                transacao.getSaldoDepois(),
                transacao.getDestinoNovo(),
                transacao.getIdadeContaDestinoDias(),
                transacao.getTransacoes24h()
        );
    }
}