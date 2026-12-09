package br.com.inteligencia.service;

import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.Oportunidade;
import br.com.inteligencia.model.StatusCriterio;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.AvaliacaoFinanceiraRepository;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import br.com.inteligencia.repository.OportunidadeRepository;
import br.com.inteligencia.repository.PrevisaoFinanceiraRepository;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.times;

class IdentificacaoOportunidadeServiceTest {

    private final ClienteService clienteService = mock(ClienteService.class);
    private final IndicadorFinanceiroRepository indicadores = mock(IndicadorFinanceiroRepository.class);
    private final AvaliacaoFinanceiraRepository avaliacoes = mock(AvaliacaoFinanceiraRepository.class);
    private final PrevisaoFinanceiraRepository previsoes = mock(PrevisaoFinanceiraRepository.class);
    private final OportunidadeRepository oportunidades = mock(OportunidadeRepository.class);

    private final IdentificacaoOportunidadeService service =
            new IdentificacaoOportunidadeService(
                    clienteService,
                    new OportunidadeService(new RiscoFinanceiroService()),
                    indicadores, avaliacoes, previsoes, oportunidades);

    @Test
    void persisteCincoOportunidadesComDadosInsuficientes() {
        Cliente cliente = mock(Cliente.class);
        when(cliente.getId()).thenReturn(543L);
        when(clienteService.buscarPorId(543L)).thenReturn(cliente);

        when(oportunidades.save(any(Oportunidade.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var resultados = service.processar(
                543L, LocalDate.of(2026, 11, 30));

        assertEquals(5, resultados.size());

        assertTrue(resultados.stream().allMatch(
                resultado -> resultado.statusCriterio() == StatusCriterio.INDETERMINADO));

        assertTrue(resultados.stream().allMatch(
                resultado -> resultado.status() == StatusResultado.DADOS_INSUFICIENTES));

        assertTrue(resultados.stream().allMatch(
                resultado -> !resultado.evidencias().isEmpty()));

        verify(oportunidades, times(5)).save(any(Oportunidade.class));
    }
}