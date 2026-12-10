package br.com.inteligencia.dto;

import br.com.inteligencia.model.Oportunidade;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.StatusCriterio;
import br.com.inteligencia.model.StatusResultado;
import java.time.LocalDate;
import java.util.List;

public record OportunidadeResponse(
        Long id,
        Long clienteId,
        LocalDate dataReferencia,
        Integer periodoDias,
        OrigemDados origemDados,
        String categoria,
        StatusResultado status,
        StatusCriterio statusCriterio,
        String justificativa,
        List<String> evidencias
) {
    public static OportunidadeResponse from(Oportunidade oportunidade) {
        return new OportunidadeResponse(
                oportunidade.getId(),
                oportunidade.getCliente().getId(),
                oportunidade.getDataReferencia(),
                oportunidade.getPeriodoDias(),
                oportunidade.getOrigemDados(),
                oportunidade.getCategoria(),
                oportunidade.getStatus(),
                oportunidade.getStatusCriterio(),
                oportunidade.getJustificativa(),
                List.copyOf(oportunidade.getEvidencias())
        );
    }
}