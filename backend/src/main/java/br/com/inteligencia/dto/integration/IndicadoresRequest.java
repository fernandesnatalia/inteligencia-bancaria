package br.com.inteligencia.dto.integration;

import java.time.LocalDate;
import java.util.List;

public record IndicadoresRequest(
        Long clienteId,
        LocalDate dataReferencia,
        Integer periodoDias,
        LocalDate inicioHistoricoDisponivel,
        LocalDate fimHistoricoDisponivel,
        List<TransacaoIndicadoresRequest> transacoes
) {
}