package br.com.inteligencia.controller;

import br.com.inteligencia.service.AnaliseCarteiraService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/carteira")
public class AnaliseCarteiraController {

    private final AnaliseCarteiraService service;

    public AnaliseCarteiraController(AnaliseCarteiraService service) {
        this.service = service;
    }

    @GetMapping("/analise-financeira")
    public AnaliseCarteiraService.Resultado consultar(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate dataReferencia
    ) {
        return service.consultar(dataReferencia);
    }
}