package br.com.inteligencia.controller;

import br.com.inteligencia.dto.SegmentacaoClienteResponse;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.service.SegmentacaoClienteService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/clientes/{id}/segmentacao")
public class SegmentacaoClienteController {

    private final SegmentacaoClienteService segmentacaoClienteService;

    public SegmentacaoClienteController(
            SegmentacaoClienteService segmentacaoClienteService
    ) {
        this.segmentacaoClienteService = segmentacaoClienteService;
    }

    @PostMapping
    public SegmentacaoClienteResponse processar(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia,
            @RequestParam(defaultValue = "90") Integer periodoDias,
            @RequestParam(defaultValue = "PAGBANK") OrigemDados origemDados
    ) {
        return segmentacaoClienteService.processar(
                id, dataReferencia, periodoDias, origemDados);
    }

    @GetMapping
    public SegmentacaoClienteResponse consultar(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia,
            @RequestParam(defaultValue = "90") Integer periodoDias,
            @RequestParam(defaultValue = "PAGBANK") OrigemDados origemDados
    ) {
        return segmentacaoClienteService.consultar(
                id, dataReferencia, periodoDias, origemDados);
    }
}