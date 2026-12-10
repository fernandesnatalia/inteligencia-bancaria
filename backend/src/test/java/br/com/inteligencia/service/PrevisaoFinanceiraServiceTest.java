package br.com.inteligencia.service;

import br.com.inteligencia.dto.IndicadorFinanceiroResponse;
import br.com.inteligencia.dto.PrevisaoFinanceiraResponse;
import br.com.inteligencia.dto.integration.PrevisaoRequest;
import br.com.inteligencia.dto.integration.PrevisaoResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.integration.PrevisorFinanceiroAdapter;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.PrevisaoFinanceira;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.PrevisaoFinanceiraRepository;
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
class PrevisaoFinanceiraServiceTest {

    private static final Long CLIENTE_ID = 543L;
    private static final LocalDate DATA_REFERENCIA = LocalDate.of(2026, 11, 30);
    private static final Integer PERIODO = 30;
    private static final Integer HORIZONTE = 30;
    private static final OrigemDados ORIGEM = OrigemDados.PAGBANK;
    private static final BigDecimal RESULTADO = new BigDecimal("-1250.3500");

    @Mock
    private ClienteService clienteService;

    @Mock
    private IndicadorFinanceiroService indicadorFinanceiroService;

    @Mock
    private PrevisorFinanceiroAdapter previsorFinanceiroAdapter;

    @Mock
    private PrevisaoFinanceiraRepository previsaoFinanceiraRepository;

    @InjectMocks
    private PrevisaoFinanceiraService previsaoFinanceiraService;

    private Cliente cliente;
    private IndicadorFinanceiro indicador;
    private PrevisaoResponse respostaPython;

    @BeforeEach
    void setUp() {
        cliente = mock(Cliente.class);

        indicador = new IndicadorFinanceiro();
        indicador.setCliente(cliente);
        indicador.setDataReferencia(DATA_REFERENCIA);
        indicador.setPeriodoDias(PERIODO);
        indicador.setOrigemDados(ORIGEM);
        indicador.setStatus(StatusResultado.PROCESSADO);
        indicador.setEntradas(new BigDecimal("2000.00"));
        indicador.setSaidas(new BigDecimal("3500.00"));
        indicador.setResultadoFinanceiro(new BigDecimal("-1500.00"));
        indicador.setSaldoConsolidado(new BigDecimal("-4000.00"));
        indicador.setSaldoMedio(new BigDecimal("-3000.00"));
        indicador.setTicketMedio(new BigDecimal("250.00"));
        indicador.setFrequenciaTransacional(22);

        respostaPython = new PrevisaoResponse(
                CLIENTE_ID,
                DATA_REFERENCIA,
                HORIZONTE,
                RESULTADO,
                "previsao-v1"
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
        when(previsaoFinanceiraRepository.save(any(PrevisaoFinanceira.class)))
                .thenAnswer(invocacao -> invocacao.getArgument(0));
    }

    @Test
    void deveProcessarPrevisao() {
        prepararIndicadores();
        prepararPersistencia();

        when(previsaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
                        CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM, HORIZONTE))
                .thenReturn(Optional.empty());

        when(previsorFinanceiroAdapter.calcular(any(PrevisaoRequest.class)))
                .thenReturn(respostaPython);

        PrevisaoFinanceiraResponse resultado = previsaoFinanceiraService.processar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM);

        assertEquals(CLIENTE_ID, resultado.clienteId());
        assertEquals(StatusResultado.PROCESSADO, resultado.status());
        assertEquals(RESULTADO, resultado.resultadoFinanceiroPrevisto());
        assertEquals(HORIZONTE, resultado.horizonteDias());
        assertEquals("previsao-v1", resultado.versaoModelo());
        assertEquals(DATA_REFERENCIA, resultado.dataReferencia());
        assertEquals(PERIODO, resultado.periodoDias());
        assertEquals(ORIGEM, resultado.origemDados());
        assertNotNull(resultado.dataProcessamento());

        ArgumentCaptor<PrevisaoRequest> captor =
                ArgumentCaptor.forClass(PrevisaoRequest.class);

        verify(previsorFinanceiroAdapter).calcular(captor.capture());

        assertEquals(CLIENTE_ID, captor.getValue().clienteId());
        assertEquals(PERIODO, captor.getValue().periodoDias());
        assertEquals(indicador.getEntradas(), captor.getValue().indicadores().entradas());
        assertEquals(indicador.getSaidas(), captor.getValue().indicadores().saidas());
        assertEquals(indicador.getResultadoFinanceiro(), captor.getValue().indicadores().resultadoFinanceiro());
        assertEquals(indicador.getSaldoConsolidado(), captor.getValue().indicadores().saldoConsolidado());
        assertEquals(indicador.getSaldoMedio(), captor.getValue().indicadores().saldoMedio());
        assertEquals(indicador.getTicketMedio(), captor.getValue().indicadores().ticketMedio());
        assertEquals(indicador.getFrequenciaTransacional(), captor.getValue().indicadores().frequenciaTransacional());

        verify(previsaoFinanceiraRepository).save(any(PrevisaoFinanceira.class));
    }

    @Test
    void deveAtualizarPrevisaoExistente() {
        prepararIndicadores();
        prepararPersistencia();

        PrevisaoFinanceira existente = new PrevisaoFinanceira();

        when(previsaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
                        CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM, HORIZONTE))
                .thenReturn(Optional.of(existente));

        when(previsorFinanceiroAdapter.calcular(any(PrevisaoRequest.class)))
                .thenReturn(respostaPython);

        previsaoFinanceiraService.processar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM);

        verify(previsaoFinanceiraRepository).save(existente);

        assertEquals(RESULTADO, existente.getResultadoFinanceiroPrevisto());
        assertEquals(StatusResultado.PROCESSADO, existente.getStatus());
    }

    @Test
    void deveConsultarPrevisaoPersistida() {
        when(cliente.getId()).thenReturn(CLIENTE_ID);
        when(clienteService.buscarPorId(CLIENTE_ID)).thenReturn(cliente);

        PrevisaoFinanceira previsao = new PrevisaoFinanceira();
        previsao.setCliente(cliente);
        previsao.setDataReferencia(DATA_REFERENCIA);
        previsao.setPeriodoDias(PERIODO);
        previsao.setOrigemDados(ORIGEM);
        previsao.setStatus(StatusResultado.PROCESSADO);
        previsao.setHorizonteDias(HORIZONTE);
        previsao.setResultadoFinanceiroPrevisto(RESULTADO);
        previsao.setVersaoModelo("previsao-v1");
        previsao.setDataProcessamento(LocalDateTime.now());

        when(previsaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
                        CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM, HORIZONTE))
                .thenReturn(Optional.of(previsao));

        PrevisaoFinanceiraResponse resultado = previsaoFinanceiraService.consultar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM);

        assertEquals(RESULTADO, resultado.resultadoFinanceiroPrevisto());
        assertEquals(StatusResultado.PROCESSADO, resultado.status());

        verifyNoInteractions(previsorFinanceiroAdapter);
    }

    @Test
    void deveRejeitarPeriodoIncompativel() {
        assertThrows(RequisicaoInvalidaException.class,
                () -> previsaoFinanceiraService.processar(CLIENTE_ID, DATA_REFERENCIA, 90, ORIGEM));

        verifyNoInteractions(previsorFinanceiroAdapter);
        verifyNoInteractions(previsaoFinanceiraRepository);
    }

    @Test
    void deveRejeitarOrigemConsolidada() {
        assertThrows(RequisicaoInvalidaException.class,
                () -> previsaoFinanceiraService.processar(
                        CLIENTE_ID, DATA_REFERENCIA, PERIODO, OrigemDados.CONSOLIDADA));

        verifyNoInteractions(previsorFinanceiroAdapter);
        verifyNoInteractions(previsaoFinanceiraRepository);
    }

    @Test
    void deveRetornarErroQuandoClienteNaoExiste() {
        when(clienteService.buscarPorId(CLIENTE_ID))
                .thenThrow(new NaoEncontradoException("Cliente não encontrado."));

        assertThrows(NaoEncontradoException.class,
                () -> previsaoFinanceiraService.processar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM));

        verifyNoInteractions(previsorFinanceiroAdapter);
    }

    @Test
    void deveRetornarErroQuandoIndicadoresNaoExistem() {
        when(clienteService.buscarPorId(CLIENTE_ID)).thenReturn(cliente);

        when(indicadorFinanceiroService.consultar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM))
                .thenThrow(new NaoEncontradoException("Indicadores não encontrados."));

        assertThrows(NaoEncontradoException.class,
                () -> previsaoFinanceiraService.processar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM));

        verifyNoInteractions(previsorFinanceiroAdapter);
    }

    @Test
    void devePersistirDadosInsuficientesSemAcionarModelo() {
        indicador.setStatus(StatusResultado.DADOS_INSUFICIENTES);

        prepararIndicadores();
        prepararPersistencia();

        PrevisaoFinanceiraResponse resultado = previsaoFinanceiraService.processar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM);

        assertEquals(StatusResultado.DADOS_INSUFICIENTES, resultado.status());
        assertEquals(HORIZONTE, resultado.horizonteDias());
        assertNull(resultado.resultadoFinanceiroPrevisto());
        assertNull(resultado.versaoModelo());

        verifyNoInteractions(previsorFinanceiroAdapter);
        verify(previsaoFinanceiraRepository).save(any(PrevisaoFinanceira.class));
    }

    @Test
    void deveImpedirInferenciaQuandoTodosIndicadoresSaoNulos() {
        indicador.setEntradas(null);
        indicador.setSaidas(null);
        indicador.setResultadoFinanceiro(null);
        indicador.setSaldoConsolidado(null);
        indicador.setSaldoMedio(null);
        indicador.setTicketMedio(null);
        indicador.setFrequenciaTransacional(null);

        prepararIndicadores();
        prepararPersistencia();

        PrevisaoFinanceiraResponse resultado = previsaoFinanceiraService.processar(
                CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM);

        assertEquals(StatusResultado.DADOS_INSUFICIENTES, resultado.status());
        assertNull(resultado.resultadoFinanceiroPrevisto());

        verifyNoInteractions(previsorFinanceiroAdapter);
    }

    @Test
    void deveRetornarErroQuandoServicoPythonEstaIndisponivel() {
        prepararIndicadores();

        when(previsorFinanceiroAdapter.calcular(any(PrevisaoRequest.class)))
                .thenThrow(new ServicoIndisponivelException("Serviço indisponível."));

        assertThrows(ServicoIndisponivelException.class,
                () -> previsaoFinanceiraService.processar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM));

        verify(previsaoFinanceiraRepository, never()).save(any());
    }

    @Test
    void deveRejeitarResultadoPythonIncompativel() {
        prepararIndicadores();

        PrevisaoResponse respostaInvalida = new PrevisaoResponse(
                999L,
                DATA_REFERENCIA,
                HORIZONTE,
                RESULTADO,
                "previsao-v1"
        );

        when(previsorFinanceiroAdapter.calcular(any(PrevisaoRequest.class)))
                .thenReturn(respostaInvalida);

        assertThrows(ServicoIndisponivelException.class,
                () -> previsaoFinanceiraService.processar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM));

        verify(previsaoFinanceiraRepository, never()).save(any());
    }

    @Test
    void deveRetornarErroQuandoPrevisaoNaoExiste() {
        when(clienteService.buscarPorId(CLIENTE_ID)).thenReturn(cliente);

        when(previsaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
                        CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM, HORIZONTE))
                .thenReturn(Optional.empty());

        assertThrows(NaoEncontradoException.class,
                () -> previsaoFinanceiraService.consultar(CLIENTE_ID, DATA_REFERENCIA, PERIODO, ORIGEM));

        verifyNoInteractions(previsorFinanceiroAdapter);
    }
}