package br.com.inteligencia.service;

import br.com.inteligencia.dto.ClienteResponse;
import br.com.inteligencia.dto.ProcessamentoRequest;
import br.com.inteligencia.dto.ProcessamentoResponse;
import br.com.inteligencia.model.OrigemDados;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class ProcessamentoService {

    private static final Logger log =
            LoggerFactory.getLogger(ProcessamentoService.class);

    private final ClienteService clienteService;
    private final IndicadorFinanceiroService indicadorFinanceiroService;

    public ProcessamentoService(
            ClienteService clienteService,
            IndicadorFinanceiroService indicadorFinanceiroService
    ) {
        this.clienteService = clienteService;
        this.indicadorFinanceiroService = indicadorFinanceiroService;
    }

    public ProcessamentoResponse processar(
            Long clienteId,
            ProcessamentoRequest request
    ) {
        List<ClienteResponse> clientes = clienteId == null
                ? clienteService.listar()
                : List.of(clienteService.consultarPorId(clienteId));

        int clientesProcessados = 0;
        int resultadosPersistidos = 0;

        log.info("Iniciando processamento de {} cliente(s). Data de referência: {}",
                clientes.size(), request.dataReferencia());

        for (ClienteResponse cliente : clientes) {

            List<OrigemDados> origens = cliente.openFinance()
                    ? List.of(OrigemDados.PAGBANK, OrigemDados.CONSOLIDADA)
                    : List.of(OrigemDados.PAGBANK);

            for (Integer periodo : IndicadorFinanceiroService.PERIODOS_VALIDOS) {
                for (OrigemDados origem : origens) {

                    indicadorFinanceiroService.processar(
                            cliente.id(),
                            request.dataReferencia(),
                            periodo,
                            origem
                    );

                    resultadosPersistidos++;
                }
            }

            clientesProcessados++;

            log.info("Progresso: {}/{} clientes. Resultados persistidos: {}",
                    clientesProcessados, clientes.size(), resultadosPersistidos);
        }

        log.info("Processamento concluído. Clientes: {}. Resultados persistidos: {}",
                clientesProcessados, resultadosPersistidos);

        return new ProcessamentoResponse(
                request.dataReferencia(),
                clientesProcessados,
                resultadosPersistidos
        );
    }
}