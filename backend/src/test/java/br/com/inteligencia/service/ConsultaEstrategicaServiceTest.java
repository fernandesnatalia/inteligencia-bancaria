package br.com.inteligencia.service;

import br.com.inteligencia.model.AvaliacaoFinanceira;
import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.Oportunidade;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.SegmentacaoCliente;
import br.com.inteligencia.model.StatusCriterio;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.model.TipoOportunidade;
import br.com.inteligencia.repository.AvaliacaoFinanceiraRepository;
import br.com.inteligencia.repository.OportunidadeRepository;
import br.com.inteligencia.repository.SegmentacaoClienteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.time.LocalDate;
import java.util.List;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ConsultaEstrategicaServiceTest {

    private final AvaliacaoFinanceiraRepository avaliacaoRepository =
            mock(AvaliacaoFinanceiraRepository.class);

    private final SegmentacaoClienteRepository segmentacaoRepository =
            mock(SegmentacaoClienteRepository.class);

    private final OportunidadeRepository oportunidadeRepository =
            mock(OportunidadeRepository.class);

    private final ConsultaEstrategicaService service =
            new ConsultaEstrategicaService(
                    avaliacaoRepository, segmentacaoRepository, oportunidadeRepository);

    private final LocalDate referencia = LocalDate.of(2026, 11, 30);

    @BeforeEach
    void prepararDados() {
        Cliente cliente = mock(Cliente.class);
        when(cliente.getId()).thenReturn(543L);
        when(cliente.isOpenFinance()).thenReturn(false);

        AvaliacaoFinanceira avaliacao = new AvaliacaoFinanceira();
        avaliacao.setCliente(cliente);
        avaliacao.setClassificacao("ALTO");

        SegmentacaoCliente segmentacao = new SegmentacaoCliente();
        segmentacao.setCliente(cliente);
        segmentacao.setSegmento("Pressão financeira elevada");
        segmentacao.setStatus(StatusResultado.PROCESSADO);

        Oportunidade preventiva = new Oportunidade();
        preventiva.setCliente(cliente);
        preventiva.setCategoria("ACOMPANHAMENTO_PREVENTIVO");
        preventiva.setOrigemDados(OrigemDados.PAGBANK);
        preventiva.setStatusCriterio(StatusCriterio.CONFIRMADO);

        Oportunidade reservas = new Oportunidade();
        reservas.setCliente(cliente);
        reservas.setCategoria("FORMACAO_RESERVAS");
        reservas.setOrigemDados(OrigemDados.PAGBANK);
        reservas.setStatusCriterio(StatusCriterio.INDETERMINADO);

        Oportunidade centralizacao = new Oportunidade();
        centralizacao.setCliente(cliente);
        centralizacao.setCategoria("CENTRALIZACAO_BANCARIA");
        centralizacao.setOrigemDados(OrigemDados.CONSOLIDADA);
        centralizacao.setStatusCriterio(StatusCriterio.CONFIRMADO);

        when(avaliacaoRepository
                .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                        referencia, 30, OrigemDados.PAGBANK))
                .thenReturn(List.of(avaliacao));

        when(segmentacaoRepository
                .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                        referencia, 90, OrigemDados.PAGBANK))
                .thenReturn(List.of(segmentacao));

        when(oportunidadeRepository
                .findAllByDataReferenciaAndPeriodoDias(referencia, 30))
                .thenReturn(List.of(preventiva, reservas, centralizacao));
    }

    @Test
    void consultaCarteiraSemFiltros() {
        var resultado = service.consultar(referencia, null, null, null);

        assertEquals(1, resultado.size());
        assertEquals(543L, resultado.getFirst().clienteId());
        assertEquals(CategoriaRisco.ALTO, resultado.getFirst().risco());
    }

    @Test
    void combinaFiltrosEEncontraCliente() {
        var resultado = service.consultar(
                referencia,
                CategoriaRisco.ALTO,
                "Pressão financeira elevada",
                TipoOportunidade.ACOMPANHAMENTO_PREVENTIVO);

        assertEquals(1, resultado.size());
    }

    @Test
    void retornaListaVaziaQuandoRiscoNaoCorresponde() {
        assertTrue(service.consultar(
                referencia, CategoriaRisco.BAIXO, null, null).isEmpty());
    }

    @Test
    void retornaListaVaziaQuandoSegmentoNaoCorresponde() {
        assertTrue(service.consultar(
                referencia, null, "Alta atividade transacional", null).isEmpty());
    }

    @Test
    void naoConsideraOportunidadeIndeterminadaComoConfirmada() {
        assertTrue(service.consultar(
                referencia, null, null,
                TipoOportunidade.FORMACAO_RESERVAS).isEmpty());
    }

    @Test
    void naoExpoeOportunidadeConsolidadaSemConsentimento() {
        assertTrue(service.consultar(
                referencia, null, null,
                TipoOportunidade.CENTRALIZACAO_BANCARIA).isEmpty());
    }
}