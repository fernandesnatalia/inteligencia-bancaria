package br.com.inteligencia.dto;

import br.com.inteligencia.model.ContaBancaria;
import br.com.inteligencia.model.InstituicaoFinanceira;

public record ContaBancariaResponse(
        Long id,
        Long clienteId,
        String numeroConta,
        InstituicaoFinanceira instituicaoFinanceira,
        String tipoConta
) {

    public static ContaBancariaResponse from(ContaBancaria conta) {
        return new ContaBancariaResponse(
                conta.getId(),
                conta.getCliente().getId(),
                conta.getNumeroConta(),
                conta.getInstituicaoFinanceira(),
                conta.getTipoConta()
        );
    }
}