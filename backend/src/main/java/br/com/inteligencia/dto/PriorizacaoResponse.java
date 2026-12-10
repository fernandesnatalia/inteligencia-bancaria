package br.com.inteligencia.dto;

import br.com.inteligencia.service.PriorizacaoService.ItemPriorizacao;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record PriorizacaoResponse(
        LocalDate dataReferencia,
        Integer periodoDias,
        List<ItemPriorizacao> determinados,
        List<ItemPriorizacao> indeterminados,
        Map<Long, List<String>> justificativas
) {
}