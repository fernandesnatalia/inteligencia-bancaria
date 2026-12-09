package br.com.inteligencia.controller;

import br.com.inteligencia.dto.PriorizacaoResponse;
import br.com.inteligencia.service.PriorizacaoEstrategicaService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/prioridades")
public class PriorizacaoEstrategicaController {

    private final PriorizacaoEstrategicaService priorizacaoEstrategicaService;

    public PriorizacaoEstrategicaController(
            PriorizacaoEstrategicaService priorizacaoEstrategicaService
    ) {
        this.priorizacaoEstrategicaService = priorizacaoEstrategicaService;
    }

    @GetMapping("/preventiva")
    public PriorizacaoResponse consultarPreventiva(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia
    ) {
        return priorizacaoEstrategicaService.consultarPreventiva(dataReferencia);
    }

    @GetMapping("/comercial")
    public PriorizacaoResponse consultarComercial(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia
    ) {
        return priorizacaoEstrategicaService.consultarComercial(dataReferencia);
    }
}