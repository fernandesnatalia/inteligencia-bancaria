package br.com.inteligencia.controller;

import br.com.inteligencia.dto.OportunidadeResponse;
import br.com.inteligencia.service.IdentificacaoOportunidadeService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/clientes/{id}/oportunidades")
public class OportunidadeController {

    private final IdentificacaoOportunidadeService identificacaoOportunidadeService;

    public OportunidadeController(
            IdentificacaoOportunidadeService identificacaoOportunidadeService
    ) {
        this.identificacaoOportunidadeService = identificacaoOportunidadeService;
    }

    @PostMapping
    public List<OportunidadeResponse> processar(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia
    ) {
        return identificacaoOportunidadeService.processar(id, dataReferencia);
    }

    @GetMapping
    public List<OportunidadeResponse> consultar(
            @PathVariable Long id,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataReferencia
    ) {
        return identificacaoOportunidadeService.consultar(id, dataReferencia);
    }
}