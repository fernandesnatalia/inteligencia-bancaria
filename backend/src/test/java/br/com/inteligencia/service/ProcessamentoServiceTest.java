package br.com.inteligencia.service;

import br.com.inteligencia.dto.ProcessamentoRequest;
import br.com.inteligencia.dto.integration.IndicadoresRequest;
import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.integration.CalculadoraIndicadoresAdapter;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import java.util.List;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProcessamentoServiceTest {

    @Test
    void processaVisaoInternaEConsolidadaQuandoConsentimentoEstaAtivo() {
        ClienteService clienteService = mock(ClienteService.class);
        TransacaoService transacaoService = mock(TransacaoService.class);
        CalculadoraIndicadoresAdapter adapter = mock(CalculadoraIndicadoresAdapter.class);
        IndicadorFinanceiroService indicadorService = mock(IndicadorFinanceiroService.class);
        IndicadorFinanceiroRepository indicadorRepository =
                mock(IndicadorFinanceiroRepository.class);
        Cliente cliente = mock(Cliente.class);
        when(cliente.getId()).thenReturn(10L);
        when(cliente.isOpenFinance()).thenReturn(true);
        when(clienteService.listarEntidades()).thenReturn(List.of(cliente));
        when(transacaoService.listarParaIndicadores(10L)).thenReturn(List.of());
        when(adapter.calcularLote(anyList())).thenAnswer(invocation -> {
            List<IndicadoresRequest> requests = invocation.getArgument(0);

            return requests.stream()
                    .map(request -> new IndicadoresResponse(
                            request.clienteId(), request.dataReferencia(), request.periodoDias(),
                            null, null, null, null, null, null, null, null, null, null, null,
                            null, null, null, null, null, null))
                    .toList();
        });

        ProcessamentoService service = new ProcessamentoService(
                clienteService, transacaoService, adapter, indicadorService, indicadorRepository);
        LocalDate referencia = LocalDate.of(2026, 12, 1);
        var response = service.processar(new ProcessamentoRequest(referencia, 30, null, null));

        assertEquals(1, response.clientesProcessados());
        assertEquals(2, response.indicadoresAtualizados());
        verify(indicadorService).persistir(10L, referencia, 30, OrigemDados.PAGBANK,
                new IndicadoresResponse(10L, referencia, 30,
                        null, null, null, null, null, null, null, null, null, null, null,
                        null, null, null, null, null, null));
        verify(indicadorService).persistir(10L, referencia, 30, OrigemDados.CONSOLIDADA,
                new IndicadoresResponse(10L, referencia, 30,
                        null, null, null, null, null, null, null, null, null, null, null,
                        null, null, null, null, null, null));
        verify(adapter, times(1)).calcularLote(anyList());
    }

    @Test
    void rejeitaPeriodoForaDaListaDoCookbook() {
        ClienteService clienteService = mock(ClienteService.class);
        ProcessamentoService service = new ProcessamentoService(
                clienteService,
                mock(TransacaoService.class),
                mock(CalculadoraIndicadoresAdapter.class),
                mock(IndicadorFinanceiroService.class),
                mock(IndicadorFinanceiroRepository.class));

        assertThrows(RequisicaoInvalidaException.class, () -> service.processar(
                new ProcessamentoRequest(LocalDate.of(2026, 12, 1), 45, null, null)));
    }
}
