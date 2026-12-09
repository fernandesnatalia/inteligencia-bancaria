package br.com.inteligencia.controller;

import br.com.inteligencia.dto.ClienteEstrategicoResponse;
import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.TipoOportunidade;
import br.com.inteligencia.service.ConsultaEstrategicaService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/avaliacoes")
public class ConsultaEstrategicaController {

    private final ConsultaEstrategicaService consultaEstrategicaService;

    public ConsultaEstrategicaController(
            ConsultaEstrategicaService consultaEstrategicaService
    ) {
        this.consultaEstrategicaService = consultaEstrategicaService;
    }

    @GetMapping("/clientes")
    public List<ClienteEstrategicoResponse> consultar(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia,
            @RequestParam(required = false) CategoriaRisco risco,
            @RequestParam(required = false) String segmento,
            @RequestParam(required = false) TipoOportunidade oportunidade
    ) {
        return consultaEstrategicaService.consultar(
                dataReferencia, risco, segmento, oportunidade);
    }
}