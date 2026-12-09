package br.com.inteligencia.service;

import br.com.inteligencia.model.AvaliacaoFinanceira;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.Oportunidade;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.Prioridade;
import br.com.inteligencia.model.StatusCriterio;
import br.com.inteligencia.repository.AvaliacaoFinanceiraRepository;
import br.com.inteligencia.repository.OportunidadeRepository;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import java.util.List;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class PriorizacaoEstrategicaServiceTest {

    private final AvaliacaoFinanceiraRepository avaliacaoRepository =
            mock(AvaliacaoFinanceiraRepository.class);

    private final OportunidadeRepository oportunidadeRepository =
            mock(OportunidadeRepository.class);

    private final PriorizacaoEstrategicaService service =
            new PriorizacaoEstrategicaService(
                    new PriorizacaoService(),
                    avaliacaoRepository,
                    oportunidadeRepository);

    private final LocalDate referencia = LocalDate.of(2026, 11, 30);

    @Test
    void ordenaPrioridadesPreventivasComDesempate() {
        AvaliacaoFinanceira primeira = criarAvaliacao(10L, "ALTO", 3);
        AvaliacaoFinanceira segunda = criarAvaliacao(20L, "ALTO", 4);
        AvaliacaoFinanceira terceira = criarAvaliacao(30L, "ALTO", 4);
        AvaliacaoFinanceira quarta = criarAvaliacao(40L, "MODERADO", 2);
        AvaliacaoFinanceira quinta = criarAvaliacao(50L, "INDETERMINADO", 0);

        when(avaliacaoRepository
                .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                        referencia, 30, OrigemDados.PAGBANK))
                .thenReturn(List.of(quinta, terceira, primeira, quarta, segunda));

        var resultado = service.consultarPreventiva(referencia);

        assertEquals(
                List.of(20L, 30L, 10L, 40L),
                resultado.determinados().stream()
                        .map(item -> item.clienteId())
                        .toList());

        assertEquals(50L, resultado.indeterminados().getFirst().clienteId());
        assertEquals(5, resultado.justificativas().size());
    }

    @Test
    void calculaPrioridadeComercialIndependentementeDoAcompanhamentoPreventivo() {
        Cliente cliente = mock(Cliente.class);
        when(cliente.getId()).thenReturn(543L);
        when(cliente.isOpenFinance()).thenReturn(true);

        when(oportunidadeRepository
                .findAllByDataReferenciaAndPeriodoDias(referencia, 30))
                .thenReturn(List.of(
                        criarOportunidade(cliente, "CENTRALIZACAO_BANCARIA",
                                StatusCriterio.NAO_CONFIRMADO),
                        criarOportunidade(cliente, "CRESCIMENTO_CAPACIDADE_FINANCEIRA",
                                StatusCriterio.CONFIRMADO),
                        criarOportunidade(cliente, "FORMACAO_RESERVAS",
                                StatusCriterio.NAO_CONFIRMADO),
                        criarOportunidade(cliente, "ACOMPANHAMENTO_PREVENTIVO",
                                StatusCriterio.CONFIRMADO)));

        var resultado = service.consultarComercial(referencia);

        assertEquals(Prioridade.MEDIA,
                resultado.determinados().getFirst().prioridade());

        assertEquals(1,
                resultado.determinados().getFirst().evidenciasConfirmadas());
    }

    private AvaliacaoFinanceira criarAvaliacao(
            Long clienteId, String risco, int confirmados
    ) {
        Cliente cliente = mock(Cliente.class);
        when(cliente.getId()).thenReturn(clienteId);

        AvaliacaoFinanceira avaliacao = new AvaliacaoFinanceira();
        avaliacao.setCliente(cliente);
        avaliacao.setClassificacao(risco);

        for (int i = 0; i < confirmados; i++) {
            avaliacao.getEvidencias().add("Critério " + i + ": CONFIRMADO | Evidência");
        }

        return avaliacao;
    }

    private Oportunidade criarOportunidade(
            Cliente cliente, String categoria, StatusCriterio status
    ) {
        Oportunidade oportunidade = new Oportunidade();
        oportunidade.setCliente(cliente);
        oportunidade.setCategoria(categoria);
        oportunidade.setStatusCriterio(status);

        return oportunidade;
    }
}