package br.com.inteligencia.controller;

import br.com.inteligencia.dto.IndicadorFinanceiroResponse;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.service.IndicadorFinanceiroService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/clientes/{id}/indicadores")
public class IndicadorFinanceiroController {

    private final IndicadorFinanceiroService indicadorFinanceiroService;

    public IndicadorFinanceiroController(
            IndicadorFinanceiroService indicadorFinanceiroService
    ) {
        this.indicadorFinanceiroService = indicadorFinanceiroService;
    }

    @GetMapping
    public IndicadorFinanceiroResponse consultar(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia,
            @RequestParam(defaultValue = "30") Integer periodoDias,
            @RequestParam(defaultValue = "PAGBANK") OrigemDados origemDados
    ) {
        return indicadorFinanceiroService.consultar(id, dataReferencia, periodoDias, origemDados);
    }
}