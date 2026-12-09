package br.com.inteligencia.service;

import br.com.inteligencia.dto.ProcessamentoEstrategicoRequest;
import br.com.inteligencia.dto.ProcessamentoResponse;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.Transacao;
import br.com.inteligencia.repository.TransacaoRepository;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import java.util.List;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verifyNoInteractions;

class ProcessamentoEstrategicoServiceTest {

    private final ProcessamentoService processamento = mock(ProcessamentoService.class);
    private final ClienteService clientes = mock(ClienteService.class);
    private final TransacaoRepository transacoes = mock(TransacaoRepository.class);
    private final AvaliacaoFraudeService fraudes = mock(AvaliacaoFraudeService.class);
    private final SegmentacaoClienteService segmentacao = mock(SegmentacaoClienteService.class);
    private final PrevisaoFinanceiraService previsao = mock(PrevisaoFinanceiraService.class);
    private final AvaliacaoFinanceiraService riscos = mock(AvaliacaoFinanceiraService.class);
    private final IdentificacaoOportunidadeService oportunidades = mock(IdentificacaoOportunidadeService.class);

    private final ProcessamentoEstrategicoService service =
            new ProcessamentoEstrategicoService(
                    processamento, clientes, transacoes, fraudes,
                    segmentacao, previsao, riscos, oportunidades);

    private final LocalDate referencia = LocalDate.of(2026, 11, 30);

    @Test
    void executaProcessamentoEstrategicoEmLote() {
        Cliente cliente = mock(Cliente.class);
        when(cliente.getId()).thenReturn(543L);

        Transacao transacao = mock(Transacao.class);
        when(transacao.getId()).thenReturn(1L);

        ProcessamentoResponse resposta = mock(ProcessamentoResponse.class);
        when(resposta.indicadoresAtualizados()).thenReturn(1);

        when(processamento.processar(any())).thenReturn(resposta);
        when(clientes.listarEntidades()).thenReturn(List.of(cliente));

        when(transacoes.findByInstituicaoOrigemAndDataHoraGreaterThanEqualAndDataHoraLessThan(
                any(), any(), any())).thenReturn(List.of(transacao));

        when(oportunidades.processar(543L, referencia)).thenReturn(List.of());

        var resultado = service.processar(
                new ProcessamentoEstrategicoRequest(
                        referencia,
                        LocalDate.of(2026, 1, 1),
                        referencia));

        assertEquals(1, resultado.clientesProcessados());
        assertEquals(3, resultado.indicadoresAtualizados());
        assertEquals(1, resultado.transacoesProcessadas());

        verify(processamento, times(3)).processar(any());
        verify(fraudes).processarLote(List.of(1L));

        verify(segmentacao).processarLote(
                List.of(cliente), referencia, 90, OrigemDados.PAGBANK);

        verify(previsao).processarLote(
                List.of(cliente), referencia, 30, OrigemDados.PAGBANK);

        verify(riscos).processar(543L, referencia);
        verify(oportunidades).processar(543L, referencia);
    }

    @Test
    void rejeitaPeriodoInvalidoAntesDoProcessamento() {
        assertThrows(RequisicaoInvalidaException.class, () ->
                service.processar(new ProcessamentoEstrategicoRequest(
                        referencia,
                        referencia.plusDays(1),
                        referencia)));

        verifyNoInteractions(
                processamento, clientes, transacoes, fraudes,
                segmentacao, previsao, riscos, oportunidades);
    }
}