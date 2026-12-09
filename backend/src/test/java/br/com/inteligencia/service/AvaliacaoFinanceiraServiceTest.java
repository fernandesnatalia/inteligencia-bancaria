package br.com.inteligencia.service;

import br.com.inteligencia.model.AvaliacaoFinanceira;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.AvaliacaoFinanceiraRepository;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import br.com.inteligencia.repository.PrevisaoFinanceiraRepository;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;

class AvaliacaoFinanceiraServiceTest {

    private final ClienteService clienteService = mock(ClienteService.class);
    private final IndicadorFinanceiroRepository indicadores = mock(IndicadorFinanceiroRepository.class);
    private final PrevisaoFinanceiraRepository previsoes = mock(PrevisaoFinanceiraRepository.class);
    private final AvaliacaoFinanceiraRepository avaliacoes = mock(AvaliacaoFinanceiraRepository.class);

    private final AvaliacaoFinanceiraService service =
            new AvaliacaoFinanceiraService(
                    clienteService, new RiscoFinanceiroService(),
                    indicadores, previsoes, avaliacoes);

    private final LocalDate referencia = LocalDate.of(2026, 11, 30);

    @Test
    void persisteRiscoIndeterminadoQuandoNaoExistemIndicadores() {
        Cliente cliente = mock(Cliente.class);
        when(cliente.getId()).thenReturn(543L);
        when(clienteService.buscarPorId(543L)).thenReturn(cliente);

        when(avaliacoes.save(any(AvaliacaoFinanceira.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var resultado = service.processar(543L, referencia);

        assertEquals("INDETERMINADO", resultado.classificacao());
        assertEquals(StatusResultado.DADOS_INSUFICIENTES, resultado.status());
        assertEquals(7, resultado.evidencias().size());

        verify(avaliacoes).save(any(AvaliacaoFinanceira.class));
    }

    @Test
    void reutilizaAvaliacaoExistenteNoReprocessamento() {
        Cliente cliente = mock(Cliente.class);
        when(cliente.getId()).thenReturn(543L);
        when(clienteService.buscarPorId(543L)).thenReturn(cliente);

        AvaliacaoFinanceira existente = new AvaliacaoFinanceira();
        existente.getEvidencias().add("Evidência anterior");

        when(avaliacoes.findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                543L, referencia, 30, OrigemDados.PAGBANK))
                .thenReturn(Optional.of(existente));

        when(avaliacoes.save(existente)).thenReturn(existente);

        var resultado = service.processar(543L, referencia);

        assertEquals(7, resultado.evidencias().size());

        verify(avaliacoes).save(existente);
    }
}