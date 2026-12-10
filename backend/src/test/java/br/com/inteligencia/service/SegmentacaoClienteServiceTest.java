package br.com.inteligencia.service;

import br.com.inteligencia.dto.IndicadorFinanceiroResponse;
import br.com.inteligencia.dto.SegmentacaoClienteResponse;
import br.com.inteligencia.dto.integration.SegmentoRequest;
import br.com.inteligencia.dto.integration.SegmentoResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.integration.SegmentadorClientesAdapter;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.SegmentacaoCliente;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.SegmentacaoClienteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SegmentacaoClienteServiceTest {

    private static final Long CLIENTE_ID = 543L;
    private static final LocalDate DATA_REFERENCIA = LocalDate.of(2026, 11, 30);
    private static final Integer PERIODO = 90;
    private static final OrigemDados ORIGEM = OrigemDados.PAGBANK;

    @Mock
    private ClienteService clienteService;

    @Mock
    private IndicadorFinanceiroService indicadorFinanceiroService;

    @Mock
    private SegmentadorClientesAdapter segmentadorClientesAdapter;

    @Mock
    private SegmentacaoClienteRepository segmentacaoClienteRepository;

    @InjectMocks
    private SegmentacaoClienteService segmentacaoClienteService;

    private Cliente cliente;
    private IndicadorFinanceiro indicador;
    private SegmentoResponse respostaPython;

    @BeforeEach
    void setUp() {
        cliente = mock(Cliente.class);

        indicador = new IndicadorFinanceiro();
        indicador.setCliente(cliente);
        indicador.setDataReferencia(DATA_REFERENCIA);
        indicador.setPeriodoDias(PERIODO);
        indicador.setOrigemDados(ORIGEM);
        indicador.setStatus(StatusResultado.PROCESSADO);
        indicador.setEntradas(new BigDecimal("2842.23"));
        indicador.setSaidas(new BigDecimal("5653.61"));
        indicador.setSaldoConsolidado(new BigDecimal("-8891.92"));
        indicador.setTicketMedio(new BigDecimal("228.398780"));
        indicador.setFrequenciaTransacional(41);

        respostaPython = new SegmentoResponse(
                CLIENTE_ID,
                DATA_REFERENCIA,
                PERIODO,
                0,
                "Baixa movimentação financeira",
                "segmentacao-v1"
        );
    }

    private void prepararIndicadores() {
        when(cliente.getId()).thenReturn(CLIENTE_ID);
        when(clienteService.buscarPorId(CLIENTE_ID)).thenReturn(cliente);

        IndicadorFinanceiroResponse resposta = IndicadorFinanceiroResponse.from(indicador);

        when(indicadorFinanceiroService.consultar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM))
                .thenReturn(resposta);
    }

    private void prepararPersistencia() {
        when(segmentacaoClienteRepository.save(any(SegmentacaoCliente.class)))
                .thenAnswer(invocacao -> invocacao.getArgument(0));
    }

    @Test
    void deveProcessarSegmentacao() {
        prepararIndicadores();
        prepararPersistencia();

        when(segmentacaoClienteRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                        CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM))
                .thenReturn(Optional.empty());

        when(segmentadorClientesAdapter.classificar(any(SegmentoRequest.class)))
                .thenReturn(respostaPython);

        SegmentacaoClienteResponse resultado = segmentacaoClienteService.processar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM);

        assertEquals(CLIENTE_ID, resultado.clienteId());
        assertEquals(StatusResultado.PROCESSADO, resultado.status());
        assertEquals(0, resultado.cluster());
        assertEquals("Baixa movimentação financeira", resultado.segmento());
        assertEquals("segmentacao-v1", resultado.versaoModelo());
        assertEquals(DATA_REFERENCIA, resultado.dataReferencia());
        assertEquals(PERIODO, resultado.periodoDias());
        assertEquals(ORIGEM, resultado.origemDados());
        assertNotNull(resultado.dataProcessamento());

        ArgumentCaptor<SegmentoRequest> captor =
                ArgumentCaptor.forClass(SegmentoRequest.class);

        verify(segmentadorClientesAdapter).classificar(captor.capture());

        assertEquals(CLIENTE_ID, captor.getValue().clienteId());
        assertEquals(indicador.getEntradas(), captor.getValue().indicadores().entradas());
        assertEquals(indicador.getSaidas(), captor.getValue().indicadores().saidas());
        assertEquals(indicador.getSaldoConsolidado(),
                captor.getValue().indicadores().saldoConsolidado());

        verify(segmentacaoClienteRepository).save(any(SegmentacaoCliente.class));
    }

    @Test
    void deveAtualizarSegmentacaoExistente() {
        prepararIndicadores();
        prepararPersistencia();

        SegmentacaoCliente existente = new SegmentacaoCliente();

        when(segmentacaoClienteRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM))
                .thenReturn(Optional.of(existente));

        when(segmentadorClientesAdapter.classificar(any(SegmentoRequest.class)))
                .thenReturn(respostaPython);

        segmentacaoClienteService.processar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM);

        verify(segmentacaoClienteRepository).save(existente);

        assertEquals(0, existente.getCluster());
        assertEquals(StatusResultado.PROCESSADO, existente.getStatus());
    }

    @Test
    void deveConsultarSegmentacaoPersistida() {
        when(cliente.getId()).thenReturn(CLIENTE_ID);
        when(clienteService.buscarPorId(CLIENTE_ID)).thenReturn(cliente);

        SegmentacaoCliente segmentacao = new SegmentacaoCliente();
        segmentacao.setCliente(cliente);
        segmentacao.setDataReferencia(DATA_REFERENCIA);
        segmentacao.setPeriodoDias(PERIODO);
        segmentacao.setOrigemDados(ORIGEM);
        segmentacao.setStatus(StatusResultado.PROCESSADO);
        segmentacao.setCluster(0);
        segmentacao.setSegmento("Baixa movimentação financeira");
        segmentacao.setVersaoModelo("segmentacao-v1");
        segmentacao.setDataProcessamento(LocalDateTime.now());

        when(segmentacaoClienteRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM))
                .thenReturn(Optional.of(segmentacao));

        SegmentacaoClienteResponse resultado = segmentacaoClienteService.consultar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM);

        assertEquals(0, resultado.cluster());
        assertEquals(StatusResultado.PROCESSADO, resultado.status());

        verifyNoInteractions(segmentadorClientesAdapter);
    }

    @Test
    void deveRejeitarPeriodoIncompativel() {
        assertThrows(RequisicaoInvalidaException.class,
                () -> segmentacaoClienteService.processar(CLIENTE_ID, DATA_REFERENCIA, 30, ORIGEM));

        verifyNoInteractions(segmentadorClientesAdapter);
        verifyNoInteractions(segmentacaoClienteRepository);
    }

    @Test
    void deveRejeitarOrigemConsolidada() {
        assertThrows(RequisicaoInvalidaException.class,
                () -> segmentacaoClienteService.processar(
                        CLIENTE_ID, DATA_REFERENCIA, PERIODO, OrigemDados.CONSOLIDADA));

        verifyNoInteractions(segmentadorClientesAdapter);
        verifyNoInteractions(segmentacaoClienteRepository);
    }

    @Test
    void deveRetornarErroQuandoClienteNaoExiste() {
        when(clienteService.buscarPorId(CLIENTE_ID))
                .thenThrow(new NaoEncontradoException("Cliente não encontrado."));

        assertThrows(NaoEncontradoException.class,
                () -> segmentacaoClienteService.processar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM));

        verifyNoInteractions(segmentadorClientesAdapter);
    }

    @Test
    void deveRetornarErroQuandoIndicadoresNaoExistem() {
        when(clienteService.buscarPorId(CLIENTE_ID)).thenReturn(cliente);

        when(indicadorFinanceiroService.consultar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM))
                .thenThrow(new NaoEncontradoException("Indicadores não encontrados."));

        assertThrows(NaoEncontradoException.class,
                () -> segmentacaoClienteService.processar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM));

        verifyNoInteractions(segmentadorClientesAdapter);
    }

    @Test
    void devePersistirDadosInsuficientesSemAcionarModelo() {
        indicador.setStatus(StatusResultado.DADOS_INSUFICIENTES);

        prepararIndicadores();
        prepararPersistencia();

        SegmentacaoClienteResponse resultado = segmentacaoClienteService.processar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM);

        assertEquals(StatusResultado.DADOS_INSUFICIENTES, resultado.status());
        assertNull(resultado.cluster());
        assertNull(resultado.segmento());
        assertNull(resultado.versaoModelo());

        verifyNoInteractions(segmentadorClientesAdapter);
        verify(segmentacaoClienteRepository).save(any(SegmentacaoCliente.class));
    }

    @Test
    void deveImpedirInferenciaQuandoTodosIndicadoresSaoNulos() {
        indicador.setEntradas(null);
        indicador.setSaidas(null);
        indicador.setSaldoConsolidado(null);
        indicador.setTicketMedio(null);
        indicador.setFrequenciaTransacional(null);

        prepararIndicadores();
        prepararPersistencia();

        SegmentacaoClienteResponse resultado = segmentacaoClienteService.processar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM);

        assertEquals(StatusResultado.DADOS_INSUFICIENTES, resultado.status());
        assertNull(resultado.cluster());

        verifyNoInteractions(segmentadorClientesAdapter);
    }

    @Test
    void deveRetornarErroQuandoServicoPythonEstaIndisponivel() {
        prepararIndicadores();

        when(segmentadorClientesAdapter.classificar(any(SegmentoRequest.class)))
                .thenThrow(new ServicoIndisponivelException("Serviço indisponível."));

        assertThrows(ServicoIndisponivelException.class,
                () -> segmentacaoClienteService.processar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM));

        verify(segmentacaoClienteRepository, never()).save(any());
    }

    @Test
    void deveRejeitarResultadoPythonIncompativel() {
        prepararIndicadores();

        SegmentoResponse respostaInvalida = new SegmentoResponse(
                999L,
                DATA_REFERENCIA,
                PERIODO,
                0,
                "Baixa movimentação financeira",
                "segmentacao-v1"
        );

        when(segmentadorClientesAdapter.classificar(any(SegmentoRequest.class))).thenReturn(respostaInvalida);

        assertThrows(ServicoIndisponivelException.class,
                () -> segmentacaoClienteService.processar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM));

        verify(segmentacaoClienteRepository, never()).save(any());
    }

    @Test
    void deveRetornarErroQuandoSegmentacaoNaoExiste() {
        when(clienteService.buscarPorId(CLIENTE_ID)).thenReturn(cliente);

        when(segmentacaoClienteRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM))
                .thenReturn(Optional.empty());

        assertThrows(NaoEncontradoException.class,
                () -> segmentacaoClienteService.consultar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM));

        verifyNoInteractions(segmentadorClientesAdapter);
    }
}