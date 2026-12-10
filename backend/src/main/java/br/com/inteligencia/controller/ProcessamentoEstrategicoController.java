package br.com.inteligencia.controller;

import br.com.inteligencia.dto.ProcessamentoEstrategicoRequest;
import br.com.inteligencia.dto.ProcessamentoEstrategicoResponse;
import br.com.inteligencia.service.ProcessamentoEstrategicoService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/processamento/estrategico")
public class ProcessamentoEstrategicoController {

    private final ProcessamentoEstrategicoService processamentoEstrategicoService;

    public ProcessamentoEstrategicoController(
            ProcessamentoEstrategicoService processamentoEstrategicoService
    ) {
        this.processamentoEstrategicoService = processamentoEstrategicoService;
    }

    @PostMapping
    public ProcessamentoEstrategicoResponse processar(
            @RequestBody @Valid ProcessamentoEstrategicoRequest request
    ) {
        return processamentoEstrategicoService.processar(request);
    }
}