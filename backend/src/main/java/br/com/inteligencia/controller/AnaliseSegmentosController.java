package br.com.inteligencia.controller;

import br.com.inteligencia.service.AnaliseSegmentosService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/segmentacao")
public class AnaliseSegmentosController {

    private final AnaliseSegmentosService service;

    public AnaliseSegmentosController(AnaliseSegmentosService service) {
        this.service = service;
    }

    @GetMapping("/analise-segmentos")
    public AnaliseSegmentosService.Resultado consultar(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dataReferencia
    ) {
        return service.consultar(dataReferencia);
    }
}