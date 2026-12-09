package br.com.inteligencia.controller;

import br.com.inteligencia.dto.AvaliacaoFraudeResponse;
import br.com.inteligencia.service.RiscoTransacionalService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/riscos/transacionais")
public class RiscoTransacionalController {

    private final RiscoTransacionalService riscoTransacionalService;

    public RiscoTransacionalController(
            RiscoTransacionalService riscoTransacionalService
    ) {
        this.riscoTransacionalService = riscoTransacionalService;
    }

    @GetMapping
    public List<AvaliacaoFraudeResponse> listarAlertas(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim
    ) {
        return riscoTransacionalService.listarAlertas(inicio, fim);
    }
}