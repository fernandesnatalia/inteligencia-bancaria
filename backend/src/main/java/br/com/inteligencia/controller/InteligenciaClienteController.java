package br.com.inteligencia.controller;

import br.com.inteligencia.dto.CaracterizacaoClienteResponse;
import br.com.inteligencia.dto.CarteiraSegmentacaoResponse;
import br.com.inteligencia.service.InteligenciaClienteService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/inteligencia-clientes")
public class InteligenciaClienteController {

    private final InteligenciaClienteService inteligenciaClienteService;

    public InteligenciaClienteController(
            InteligenciaClienteService inteligenciaClienteService
    ) {
        this.inteligenciaClienteService = inteligenciaClienteService;
    }

    @GetMapping("/clientes/{id}")
    public CaracterizacaoClienteResponse consultarCliente(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia
    ) {
        return inteligenciaClienteService.consultarCliente(id, dataReferencia);
    }

    @GetMapping("/segmentos")
    public Map<String, String> consultarCaracteristicasSegmentos() {
        return inteligenciaClienteService.consultarCaracteristicasSegmentos();
    }

    @GetMapping("/carteira")
    public CarteiraSegmentacaoResponse consultarCarteira(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia
    ) {
        return inteligenciaClienteService.consultarCarteira(dataReferencia);
    }
}