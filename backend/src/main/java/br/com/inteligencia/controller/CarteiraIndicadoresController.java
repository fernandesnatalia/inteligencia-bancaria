package br.com.inteligencia.controller;

import br.com.inteligencia.dto.CarteiraIndicadoresResponse;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.service.IndicadorFinanceiroService;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/carteira/indicadores")
public class CarteiraIndicadoresController {

    private final IndicadorFinanceiroService indicadorFinanceiroService;

    public CarteiraIndicadoresController(IndicadorFinanceiroService indicadorFinanceiroService) {
        this.indicadorFinanceiroService = indicadorFinanceiroService;
    }

    @GetMapping
    public CarteiraIndicadoresResponse consultar(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia,
            @RequestParam(defaultValue = "0") Integer periodoDias,
            @RequestParam(defaultValue = "PAGBANK") OrigemDados origemDados
    ) {
        return indicadorFinanceiroService.consultarCarteira(dataReferencia, periodoDias, origemDados);
    }

    @GetMapping("/referencia-mais-recente")
    public LocalDate buscarUltimaDataReferencia(
            @RequestParam(defaultValue = "0") Integer periodoDias,
            @RequestParam(defaultValue = "PAGBANK") OrigemDados origemDados
    ) {
        return indicadorFinanceiroService.buscarUltimaDataReferencia(
                periodoDias, origemDados
        );
    }
}
