package br.com.inteligencia.dto;

import br.com.inteligencia.model.Cliente;

public record ClienteResponse(
        Long id,
        Long idCliente,
        String nome,
        Integer idade,
        boolean openFinance,
        boolean possuiInvestimentos
) {

    public static ClienteResponse from(Cliente cliente) {
        return new ClienteResponse(
                cliente.getId(),
                cliente.getIdCliente(),
                cliente.getNome(),
                cliente.getIdade(),
                cliente.isOpenFinance(),
                cliente.isPossuiInvestimentos()
        );
    }
}