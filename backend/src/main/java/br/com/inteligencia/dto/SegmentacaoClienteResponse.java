package br.com.inteligencia.dto;

import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.SegmentacaoCliente;
import br.com.inteligencia.model.StatusResultado;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record SegmentacaoClienteResponse(
        Long id,
        Long clienteId,
        LocalDate dataReferencia,
        Integer periodoDias,
        OrigemDados origemDados,
        StatusResultado status,
        Integer cluster,
        String segmento,
        String versaoModelo,
        LocalDateTime dataProcessamento
) {

    public static SegmentacaoClienteResponse from(SegmentacaoCliente segmentacao) {
        return new SegmentacaoClienteResponse(
                segmentacao.getId(),
                segmentacao.getCliente().getId(),
                segmentacao.getDataReferencia(),
                segmentacao.getPeriodoDias(),
                segmentacao.getOrigemDados(),
                segmentacao.getStatus(),
                segmentacao.getCluster(),
                segmentacao.getSegmento(),
                segmentacao.getVersaoModelo(),
                segmentacao.getDataProcessamento()
        );
    }
}