package br.com.inteligencia.controller;

import br.com.inteligencia.dto.AvaliacaoFraudeResponse;
import br.com.inteligencia.service.AvaliacaoFraudeService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/transacoes/{transacaoId}/fraude")
public class AvaliacaoFraudeController {

    private final AvaliacaoFraudeService avaliacaoFraudeService;

    public AvaliacaoFraudeController(
            AvaliacaoFraudeService avaliacaoFraudeService
    ) {
        this.avaliacaoFraudeService = avaliacaoFraudeService;
    }

    @PostMapping
    public AvaliacaoFraudeResponse processar(
            @PathVariable Long transacaoId
    ) {
        return avaliacaoFraudeService.processar(transacaoId);
    }

    @GetMapping
    public AvaliacaoFraudeResponse consultar(
            @PathVariable Long transacaoId
    ) {
        return avaliacaoFraudeService.consultar(transacaoId);
    }
}