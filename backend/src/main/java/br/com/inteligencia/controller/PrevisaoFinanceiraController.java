package br.com.inteligencia.controller;

import br.com.inteligencia.dto.PrevisaoFinanceiraResponse;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.service.PrevisaoFinanceiraService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/clientes/{id}/previsao")
public class PrevisaoFinanceiraController {

    private final PrevisaoFinanceiraService previsaoFinanceiraService;

    public PrevisaoFinanceiraController(
            PrevisaoFinanceiraService previsaoFinanceiraService
    ) {
        this.previsaoFinanceiraService = previsaoFinanceiraService;
    }

    @PostMapping
    public PrevisaoFinanceiraResponse processar(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia,
            @RequestParam(defaultValue = "30") Integer periodoDias,
            @RequestParam(defaultValue = "PAGBANK") OrigemDados origemDados
    ) {
        return previsaoFinanceiraService.processar(
                id, dataReferencia, periodoDias, origemDados);
    }

    @GetMapping
    public PrevisaoFinanceiraResponse consultar(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia,
            @RequestParam(defaultValue = "30") Integer periodoDias,
            @RequestParam(defaultValue = "PAGBANK") OrigemDados origemDados
    ) {
        return previsaoFinanceiraService.consultar(
                id, dataReferencia, periodoDias, origemDados);
    }
}