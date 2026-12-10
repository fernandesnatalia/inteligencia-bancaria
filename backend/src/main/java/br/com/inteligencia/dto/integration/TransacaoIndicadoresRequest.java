package br.com.inteligencia.dto.integration;

import br.com.inteligencia.model.Transacao;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransacaoIndicadoresRequest(
        Long idTransacao,
        String instituicao,
        String numeroConta,
        LocalDateTime dataHora,
        String categoria,
        String tipoTransacao,
        String direcao,
        BigDecimal valor,
        BigDecimal saldoAntes,
        BigDecimal saldoDepois,
        boolean transferenciaPropria
) {

    public static TransacaoIndicadoresRequest from(Transacao transacao) {
        return new TransacaoIndicadoresRequest(
                transacao.getIdTransacao(),
                transacao.getInstituicaoOrigem().name(),
                transacao.getContaBancaria().getNumeroConta(),
                transacao.getDataHora(),
                transacao.getCategoria(),
                transacao.getTipoTransacao(),
                transacao.getDirecao().name(),
                transacao.getValor(),
                transacao.getSaldoAntes(),
                transacao.getSaldoDepois(),
                transacao.isTransferenciaMesmoTitular()
        );
    }
}