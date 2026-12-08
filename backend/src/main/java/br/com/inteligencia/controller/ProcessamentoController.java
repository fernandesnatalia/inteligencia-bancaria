package br.com.inteligencia.controller;

import br.com.inteligencia.dto.ProcessamentoRequest;
import br.com.inteligencia.dto.ProcessamentoResponse;
import br.com.inteligencia.service.ProcessamentoService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/processamento")
public class ProcessamentoController {

    private final ProcessamentoService processamentoService;

    public ProcessamentoController(ProcessamentoService processamentoService) {
        this.processamentoService = processamentoService;
    }

    @PostMapping
    public ProcessamentoResponse processar(
            @RequestParam(required = false) Long clienteId,
            @RequestBody @Valid ProcessamentoRequest request
    ) {
        return processamentoService.processar(clienteId, request);
    }
}