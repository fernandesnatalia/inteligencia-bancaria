package br.com.inteligencia.controller;

import br.com.inteligencia.dto.CaracterizacaoClienteResponse;
import br.com.inteligencia.dto.CarteiraSegmentacaoResponse;
import br.com.inteligencia.service.CustomerIntelligenceService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/customer-intelligence")
public class CustomerIntelligenceController {

    private final CustomerIntelligenceService customerIntelligenceService;

    public CustomerIntelligenceController(
            CustomerIntelligenceService customerIntelligenceService
    ) {
        this.customerIntelligenceService = customerIntelligenceService;
    }

    @GetMapping("/clientes/{id}")
    public CaracterizacaoClienteResponse consultarCliente(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia
    ) {
        return customerIntelligenceService.consultarCliente(id, dataReferencia);
    }

    @GetMapping("/segmentos")
    public Map<String, String> consultarCaracteristicasSegmentos() {
        return customerIntelligenceService.consultarCaracteristicasSegmentos();
    }

    @GetMapping("/carteira")
    public CarteiraSegmentacaoResponse consultarCarteira(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia
    ) {
        return customerIntelligenceService.consultarCarteira(dataReferencia);
    }
}