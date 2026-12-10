package br.com.inteligencia.controller;

import br.com.inteligencia.dto.AvaliacaoFinanceiraResponse;
import br.com.inteligencia.service.AvaliacaoFinanceiraService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/clientes/{id}/risco")
public class AvaliacaoFinanceiraController {

    private final AvaliacaoFinanceiraService avaliacaoFinanceiraService;

    public AvaliacaoFinanceiraController(
            AvaliacaoFinanceiraService avaliacaoFinanceiraService
    ) {
        this.avaliacaoFinanceiraService = avaliacaoFinanceiraService;
    }

    @PostMapping
    public AvaliacaoFinanceiraResponse processar(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia
    ) {
        return avaliacaoFinanceiraService.processar(id, dataReferencia);
    }

    @GetMapping
    public AvaliacaoFinanceiraResponse consultar(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia
    ) {
        return avaliacaoFinanceiraService.consultar(id, dataReferencia);
    }
}