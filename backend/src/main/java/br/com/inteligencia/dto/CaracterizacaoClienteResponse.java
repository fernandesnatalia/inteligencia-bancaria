package br.com.inteligencia.dto;

public record CaracterizacaoClienteResponse(
        Long clienteId,
        SegmentacaoClienteResponse segmentacao,
        IndicadorFinanceiroResponse indicadores
) {
}