package br.com.inteligencia.service;

import br.com.inteligencia.dto.CarteiraSegmentacaoResponse;
import br.com.inteligencia.dto.PriorizacaoResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.PerfilAcesso;
import br.com.inteligencia.model.Usuario;
import br.com.inteligencia.repository.ClienteRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ContextoFinanceiroServiceTest {

    private final IndicadorFinanceiroService indicadores =
            mock(IndicadorFinanceiroService.class);

    private final RiscoTransacionalService fraudes =
            mock(RiscoTransacionalService.class);

    private final AvaliacaoFinanceiraService riscos =
            mock(AvaliacaoFinanceiraService.class);

    private final InteligenciaClienteService segmentacao =
            mock(InteligenciaClienteService.class);

    private final PrevisaoFinanceiraService previsoes =
            mock(PrevisaoFinanceiraService.class);

    private final IdentificacaoOportunidadeService oportunidades =
            mock(IdentificacaoOportunidadeService.class);

    private final PriorizacaoEstrategicaService prioridades =
            mock(PriorizacaoEstrategicaService.class);

    private final ConsultaEstrategicaService avaliacoes =
            mock(ConsultaEstrategicaService.class);

    private final ClienteRepository clienteRepository =
            mock(ClienteRepository.class);

    private final ContextoFinanceiroService service =
            new ContextoFinanceiroService(
                    indicadores, fraudes, riscos, segmentacao, previsoes,
                    oportunidades, prioridades, avaliacoes, clienteRepository);

    private final LocalDate referencia = LocalDate.of(2026, 11, 30);

    @BeforeEach
    void configurar() {
        autenticar(PerfilAcesso.ADMINISTRADOR);

        Cliente cliente = mock(Cliente.class);

        when(cliente.getId()).thenReturn(543L);
        when(cliente.getIdCliente()).thenReturn(1002L);

        when(clienteRepository.findById(543L)).thenReturn(Optional.of(cliente));

        when(clienteRepository.findByIdCliente(1002L)).thenReturn(Optional.of(cliente));

        when(prioridades.consultarPreventiva(referencia)).thenReturn(
                new PriorizacaoResponse(referencia, 30, List.of(), List.of(), Map.of()));

        when(prioridades.consultarComercial(referencia)).thenReturn(
                new PriorizacaoResponse(referencia, 30, List.of(), List.of(), Map.of()));

        when(segmentacao.consultarCarteira(referencia)).thenReturn(
                new CarteiraSegmentacaoResponse(referencia, 90, OrigemDados.PAGBANK, 0, 0, 0, Map.of()));
    }

    @AfterEach
    void limparAutenticacao() {
        SecurityContextHolder.clearContext();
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
    void preservaIdentificadorPublicoEDataDeReferencia() {
        var resultado = service.consultar(543L, referencia);

        assertEquals("CLI-00001002", resultado.get("identificadorCliente"));
        assertFalse(resultado.containsKey("clienteId"));
        assertEquals(referencia, resultado.get("dataReferencia"));
        assertEquals(OrigemDados.PAGBANK, resultado.get("origemDadosPrincipal"));
    }

    @Test
    void consultaClientePeloIdentificadorPublico() {
        var resultado = service.consultarContextoCliente("CLI-00001002", "2026-11-30");

        assertEquals("CLI-00001002", resultado.get("identificadorCliente"));
        assertFalse(resultado.containsKey("clienteId"));

        verify(clienteRepository).findByIdCliente(1002L);
    }

    @Test
    void retornaInformacaoIndisponivelQuandoIndicadoresNaoEncontrados() {
        when(indicadores.consultar(
                543L, referencia, 30, OrigemDados.PAGBANK)).thenThrow(
                new NaoEncontradoException("Indicadores não encontrados."));

        var resultado = service.consultar(543L, referencia);

        assertEquals("Informação indisponível.", resultado.get("indicadores"));
    }

    @Test
    void calculaPercentuaisDosSegmentosSobreTotalProcessado() {
        when(segmentacao.consultarCarteira(referencia)).thenReturn(
                new CarteiraSegmentacaoResponse(
                        referencia, 90, OrigemDados.PAGBANK, 200, 200, 0,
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
        when(segmentacao.consultarCarteira(referencia)).thenReturn(
                new CarteiraSegmentacaoResponse(referencia, 90, OrigemDados.PAGBANK, 0, 0, 0, Map.of()));

        var resultado = service.consultar(null, referencia);

        Map<?, ?> resumo = (Map<?, ?>) resultado.get("segmentacao");

        assertNull(resumo.get("percentualClientesSemSegmentacaoSobreTotalProcessado"));
    }

    @Test
    void naoInterpretaListaVaziaDeAlertasComoAusenciaDeFraude() {
        when(fraudes.listarAlertas(referencia.minusDays(29), referencia)).thenReturn(List.of());

        var resultado = service.consultar(543L, referencia);

        Map<?, ?> alertas = (Map<?, ?>) resultado.get("alertasFraude");

        assertEquals(0, alertas.get("quantidadeAlertasRecuperados"));

        assertEquals("Não verificada nesta consulta.", alertas.get("coberturaProcessamento"));

        assertEquals("Nenhum alerta recuperado. Não comprova ausência de transações suspeitas.", alertas.get("situacao"));
    }

    @Test
    void retornaPercentuaisIndefinidosQuandoNaoExistemPrioridades() {
        when(prioridades.consultarPreventiva(referencia)).thenReturn(
                new PriorizacaoResponse(referencia, 30, List.of(), List.of(), Map.of()));

        var resultado = service.consultar(null, referencia);

        Map<?, ?> resumo = (Map<?, ?>) resultado.get("prioridadePreventiva");

        assertEquals(0L, resumo.get("totalClientes"));
        assertEquals(0L, resumo.get("totalDeterminados"));
        assertEquals(0L, resumo.get("totalIndeterminados"));

        assertNull(resumo.get("percentualDeterminadosSobreTotal"));
        assertNull(resumo.get("percentualIndeterminadosSobreTotal"));
    }

    @Test
    void analistaDeRiscosNaoRecebeInformacoesComerciais() {
        autenticar(PerfilAcesso.ANALISTA_DE_RISCOS);

        var contexto = service.consultar(543L, referencia);

        assertTrue(contexto.containsKey("indicadores"));
        assertTrue(contexto.containsKey("previsao"));
        assertTrue(contexto.containsKey("riscoFinanceiro"));
        assertTrue(contexto.containsKey("alertasFraude"));
        assertTrue(contexto.containsKey("prioridadePreventiva"));

        assertFalse(contexto.containsKey("segmentacao"));
        assertFalse(contexto.containsKey("oportunidades"));
        assertFalse(contexto.containsKey("prioridadeComercial"));
        assertFalse(contexto.containsKey("caracteristicasSegmentos"));

        verifyNoInteractions(segmentacao, oportunidades);
        verify(prioridades, never()).consultarComercial(referencia);
    }

    @Test
    void analistaDeNegociosNaoRecebeInformacoesDeRisco() {
        autenticar(PerfilAcesso.ANALISTA_DE_NEGOCIOS);

        var contexto = service.consultar(543L, referencia);

        assertTrue(contexto.containsKey("indicadores"));
        assertTrue(contexto.containsKey("previsao"));
        assertTrue(contexto.containsKey("segmentacao"));
        assertTrue(contexto.containsKey("oportunidades"));
        assertTrue(contexto.containsKey("prioridadeComercial"));

        assertFalse(contexto.containsKey("riscoFinanceiro"));
        assertFalse(contexto.containsKey("alertasFraude"));
        assertFalse(contexto.containsKey("prioridadePreventiva"));

        verifyNoInteractions(riscos, fraudes);
        verify(prioridades, never()).consultarPreventiva(referencia);
    }

    @Test
    void toolCallingRespeitaPermissoesDoAnalistaDeRiscos() {
        autenticar(PerfilAcesso.ANALISTA_DE_RISCOS);

        var contexto = service.consultarContextoCarteira("2026-11-30");

        assertTrue(contexto.containsKey("alertasFraude"));
        assertTrue(contexto.containsKey("prioridadePreventiva"));

        assertFalse(contexto.containsKey("segmentacao"));
        assertFalse(contexto.containsKey("avaliacoes"));
        assertFalse(contexto.containsKey("prioridadeComercial"));
        assertFalse(contexto.containsKey("indicadores"));

        verifyNoInteractions(segmentacao, oportunidades, avaliacoes, indicadores);
        verify(prioridades, never()).consultarComercial(referencia);
    }

    @Test
    void toolCallingRespeitaPermissoesDoAnalistaDeNegocios() {
        autenticar(PerfilAcesso.ANALISTA_DE_NEGOCIOS);

        var contexto = service.consultarContextoCarteira("2026-11-30");

        assertTrue(contexto.containsKey("segmentacao"));
        assertTrue(contexto.containsKey("prioridadeComercial"));

        assertFalse(contexto.containsKey("alertasFraude"));
        assertFalse(contexto.containsKey("avaliacoes"));
        assertFalse(contexto.containsKey("prioridadePreventiva"));
        assertFalse(contexto.containsKey("indicadores"));

        verifyNoInteractions(riscos, fraudes, avaliacoes, indicadores);
        verify(prioridades, never()).consultarPreventiva(referencia);
    }

    @Test
    void consultaSemAutenticacaoDeveSerBloqueada() {
        SecurityContextHolder.clearContext();

        assertThrows(AccessDeniedException.class, () -> service.consultar(543L, referencia));

        verifyNoInteractions(
                indicadores, fraudes, riscos, segmentacao, previsoes,
                oportunidades, prioridades, avaliacoes, clienteRepository);
    }

    @Test
    void ferramentaSemAutenticacaoDeveSerBloqueada() {
        SecurityContextHolder.clearContext();

        assertThrows(AccessDeniedException.class, () -> service.consultarContextoCarteira("2026-11-30"));

        verifyNoInteractions(
                indicadores, fraudes, riscos, segmentacao, previsoes,
                oportunidades, prioridades, avaliacoes, clienteRepository);
    }

    private void autenticar(PerfilAcesso perfil) {
        Usuario usuario = mock(Usuario.class);
        when(usuario.getPerfil()).thenReturn(perfil);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(usuario, null, List.of()));
    }
}