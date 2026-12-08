package br.com.inteligencia.controller;

import br.com.inteligencia.dto.ClienteResponse;
import br.com.inteligencia.dto.ConsentimentoRequest;
import br.com.inteligencia.dto.ContaBancariaResponse;
import br.com.inteligencia.dto.TransacaoResponse;
import br.com.inteligencia.dto.IndicadorFinanceiroResponse;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.service.ProcessamentoService;
import br.com.inteligencia.service.ClienteService;
import br.com.inteligencia.service.ContaBancariaService;
import br.com.inteligencia.service.TransacaoService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/clientes")
public class ClienteController {

    private final ClienteService clienteService;
    private final ContaBancariaService contaBancariaService;
    private final TransacaoService transacaoService;
    private final ProcessamentoService processamentoService;

    public ClienteController(
            ClienteService clienteService,
            ContaBancariaService contaBancariaService,
            TransacaoService transacaoService,
            ProcessamentoService processamentoService) {

        this.clienteService = clienteService;
        this.contaBancariaService = contaBancariaService;
        this.transacaoService = transacaoService;
        this.processamentoService = processamentoService;
    }

    @GetMapping
    public List<ClienteResponse> listar() {
        return clienteService.listar();
    }

    @GetMapping("/{id}")
    public ClienteResponse consultar(@PathVariable Long id) {
        return clienteService.consultarPorId(id);
    }

    @GetMapping("/{id}/contas")
    public List<ContaBancariaResponse> listarContas(@PathVariable Long id) {
        return contaBancariaService.consultarPorCliente(id);
    }

    @GetMapping("/{id}/transacoes")
    public List<TransacaoResponse> listarTransacoes(
            @PathVariable Long id,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim
    ) {
        return transacaoService.consultarPorCliente(id, inicio, fim);
    }

    @PatchMapping("/{id}/consentimento")
    public ClienteResponse atualizarConsentimento(
            @PathVariable Long id,
            @RequestBody @Valid ConsentimentoRequest request
    ) {
        return clienteService.atualizarConsentimento(id, request);
    }

    @GetMapping("/{id}/indicadores")
    public IndicadorFinanceiroResponse consultarIndicadores(
            @PathVariable Long id,
            @RequestParam LocalDate dataReferencia,
            @RequestParam(defaultValue = "30") Integer periodoDias,
            @RequestParam(defaultValue = "PAGBANK") OrigemDados origemDados
    ) {
        return processamentoService.consultar(id, dataReferencia, periodoDias, origemDados);
    }
}
