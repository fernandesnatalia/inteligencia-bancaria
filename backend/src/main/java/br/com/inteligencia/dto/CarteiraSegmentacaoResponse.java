package br.com.inteligencia.dto;

import br.com.inteligencia.model.OrigemDados;
import java.time.LocalDate;
import java.util.Map;

public record CarteiraSegmentacaoResponse(
        LocalDate dataReferencia,
        Integer periodoDias,
        OrigemDados origemDados,
        long totalClientesProcessados,
        long clientesSegmentados,
        long clientesSemSegmentacao,
        Map<String, Long> distribuicaoSegmentos
) {
}