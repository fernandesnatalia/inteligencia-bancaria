package br.com.inteligencia.dto;

import java.time.LocalDate;

public record ProcessamentoEstrategicoResponse(
        LocalDate dataReferencia,
        int clientesProcessados,
        int indicadoresAtualizados,
        int transacoesProcessadas,
        int segmentacoesProcessadas,
        int previsoesProcessadas,
        int avaliacoesFinanceirasProcessadas,
        int oportunidadesProcessadas
) {
}