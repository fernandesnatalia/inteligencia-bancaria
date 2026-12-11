package br.com.inteligencia.service;

import br.com.inteligencia.dto.CarteiraSegmentacaoResponse;
import br.com.inteligencia.dto.PriorizacaoResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.model.OrigemDados;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class ContextoFinanceiroServiceTest {

    private final IndicadorFinanceiroService indicadores =
            mock(IndicadorFinanceiroService.class);

    private final RiscoTransacionalService fraudes =
            mock(RiscoTransacionalService.class);

    private final AvaliacaoFinanceiraService riscos =
            mock(AvaliacaoFinanceiraService.class);

    private final CustomerIntelligenceService segmentacao =
            mock(CustomerIntelligenceService.class);

    private final PrevisaoFinanceiraService previsoes =
            mock(PrevisaoFinanceiraService.class);

    private final IdentificacaoOportunidadeService oportunidades =
            mock(IdentificacaoOportunidadeService.class);

    private final PriorizacaoEstrategicaService prioridades =
            mock(PriorizacaoEstrategicaService.class);

    private final ConsultaEstrategicaService avaliacoes =
            mock(ConsultaEstrategicaService.class);

    private final ContextoFinanceiroService service =
            new ContextoFinanceiroService(
                    indicadores, fraudes, riscos, segmentacao, previsoes,
                    oportunidades, prioridades, avaliacoes);

    private final LocalDate referencia = LocalDate.of(2026, 11, 30);

    @BeforeEach
    void configurar() {
        when(prioridades.consultarPreventiva(referencia))
                .thenReturn(new PriorizacaoResponse(
                        referencia,
                        30,
                        List.of(),
                        List.of(),
                        Map.of()));

        when(prioridades.consultarComercial(referencia))
                .thenReturn(new PriorizacaoResponse(
                        referencia,
                        30,
                        List.of(),
                        List.of(),
                        Map.of()));

        when(segmentacao.consultarCarteira(referencia))
                .thenReturn(new CarteiraSegmentacaoResponse(
                        referencia,
                        90,
                        OrigemDados.PAGBANK,
                        0,
                        0,
                        0,
                        Map.of()));
    }

    @Test
    void retornaContextoSemSelecaoQuandoDataNaoInformada() {
        var resultado = service.consultar(null, null);

        assertEquals(
                "Nenhum contexto financeiro selecionado.",
                resultado.get("situacao"));

        verifyNoInteractions(
                indicadores, fraudes, riscos, segmentacao, previsoes,
                oportunidades, prioridades, avaliacoes);
    }

    @Test
    void preservaClienteEDataDeReferencia() {
        var resultado = service.consultar(543L, referencia);

        assertEquals(543L, resultado.get("clienteId"));
        assertEquals(referencia, resultado.get("dataReferencia"));
        assertEquals(OrigemDados.PAGBANK, resultado.get("origemDadosPrincipal"));
    }

    @Test
    void retornaInformacaoIndisponivelQuandoIndicadoresNaoEncontrados() {
        when(indicadores.consultar(
                543L, referencia, 30, OrigemDados.PAGBANK))
                .thenThrow(new NaoEncontradoException("Indicadores não encontrados."));

        var resultado = service.consultar(543L, referencia);

        assertEquals("Informação indisponível.", resultado.get("indicadores"));
    }

    @Test
    void calculaPercentuaisDosSegmentosSobreTotalProcessado() {
        when(segmentacao.consultarCarteira(referencia))
                .thenReturn(new CarteiraSegmentacaoResponse(
                        referencia,
                        90,
                        OrigemDados.PAGBANK,
                        200,
                        200,
                        0,
                        Map.of(
                                "Baixa movimentação financeira", 102L,
                                "Alta atividade transacional", 58L,
                                "Pressão financeira elevada", 40L)));

        var resultado = service.consultar(null, referencia);

        Map<?, ?> resumo = (Map<?, ?>) resultado.get("segmentacao");

        Map<?, ?> percentuais = (Map<?, ?>) resumo.get(
                "percentualClientesPorSegmentoSobreTotalProcessado");

        assertEquals(200L, resumo.get("totalClientesProcessados"));
        assertEquals(90, resumo.get("periodoDias"));

        assertEquals(
                new BigDecimal("51.00"),
                percentuais.get("Baixa movimentação financeira"));

        assertEquals(
                new BigDecimal("29.00"),
                percentuais.get("Alta atividade transacional"));

        assertEquals(
                new BigDecimal("20.00"),
                percentuais.get("Pressão financeira elevada"));
    }

    @Test
    void retornaPercentualIndefinidoQuandoNaoExistemClientesProcessados() {
        when(segmentacao.consultarCarteira(referencia))
                .thenReturn(new CarteiraSegmentacaoResponse(
                        referencia,
                        90,
                        OrigemDados.PAGBANK,
                        0,
                        0,
                        0,
                        Map.of()));

        var resultado = service.consultar(null, referencia);

        Map<?, ?> resumo = (Map<?, ?>) resultado.get("segmentacao");

        assertNull(resumo.get("percentualClientesSemSegmentacaoSobreTotalProcessado"));
    }

    @Test
    void naoInterpretaListaVaziaDeAlertasComoAusenciaDeFraude() {
        when(fraudes.listarAlertas(
                referencia.minusDays(29), referencia))
                .thenReturn(List.of());

        var resultado = service.consultar(543L, referencia);

        Map<?, ?> alertas = (Map<?, ?>) resultado.get("alertasFraude");

        assertEquals(0, alertas.get("quantidadeAlertasRecuperados"));

        assertEquals("Não verificada nesta consulta.", alertas.get("coberturaProcessamento"));

        assertEquals("Nenhum alerta recuperado. Não comprova ausência de transações suspeitas.",
                alertas.get("situacao"));
    }

    @Test
    void retornaPercentuaisIndefinidosQuandoNaoExistemPrioridades() {
        when(prioridades.consultarPreventiva(referencia))
                .thenReturn(new PriorizacaoResponse(
                        referencia,
                        30,
                        List.of(),
                        List.of(),
                        Map.of()));

        var resultado = service.consultar(null, referencia);

        Map<?, ?> resumo = (Map<?, ?>) resultado.get("prioridadePreventiva");

        assertEquals(0L, resumo.get("totalClientes"));
        assertEquals(0L, resumo.get("totalDeterminados"));
        assertEquals(0L, resumo.get("totalIndeterminados"));

        assertNull(resumo.get("percentualDeterminadosSobreTotal"));
        assertNull(resumo.get("percentualIndeterminadosSobreTotal"));
    }
}