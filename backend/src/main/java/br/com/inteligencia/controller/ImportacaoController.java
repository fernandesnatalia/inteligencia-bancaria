package br.com.inteligencia.controller;

import br.com.inteligencia.dto.ImportacaoResponse;
import br.com.inteligencia.service.ImportacaoService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/importacoes")
public class ImportacaoController {

    private final ImportacaoService importacaoService;

    public ImportacaoController(ImportacaoService importacaoService) {
        this.importacaoService = importacaoService;
    }

    @PostMapping
    public ImportacaoResponse importar() {
        return importacaoService.importar();
    }
}