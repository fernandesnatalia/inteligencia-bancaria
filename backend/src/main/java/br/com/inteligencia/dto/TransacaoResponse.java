package br.com.inteligencia.dto;

import br.com.inteligencia.model.DirecaoTransacao;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.Transacao;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TransacaoResponse(
        Long id,
        Long idTransacao,
        Long contaBancariaId,
        InstituicaoFinanceira instituicaoOrigem,
        LocalDateTime dataHora,
        String contaOrigem,
        String contaDestino,
        String tipoTransacao,
        String modalidade,
        String categoria,
        DirecaoTransacao direcao,
        BigDecimal valor,
        BigDecimal saldoAntes,
        BigDecimal saldoDepois,
        boolean transferenciaMesmoTitular,
        String destinoNovo,
        Integer idadeContaDestinoDias,
        Integer transacoes24h
) {

    public static TransacaoResponse from(Transacao transacao) {
        return new TransacaoResponse(
                transacao.getId(),
                transacao.getIdTransacao(),
                transacao.getContaBancaria().getId(),
                transacao.getInstituicaoOrigem(),
                transacao.getDataHora(),
                transacao.getContaOrigem(),
                transacao.getContaDestino(),
                transacao.getTipoTransacao(),
                transacao.getModalidade(),
                transacao.getCategoria(),
                transacao.getDirecao(),
                transacao.getValor(),
                transacao.getSaldoAntes(),
                transacao.getSaldoDepois(),
                transacao.isTransferenciaMesmoTitular(),
                transacao.getDestinoNovo(),
                transacao.getIdadeContaDestinoDias(),
                transacao.getTransacoes24h()
        );
    }
}