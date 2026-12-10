package br.com.inteligencia.service;

import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.integration.CalculadoraIndicadoresAdapter;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.time.LocalDate;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class IndicadorFinanceiroServiceTest {

    @Mock
    private IndicadorFinanceiroRepository indicadorFinanceiroRepository;

    @Mock
    private ClienteService clienteService;

    @Mock
    private TransacaoService transacaoService;

    @Mock
    private CalculadoraIndicadoresAdapter calculadoraIndicadoresAdapter;

    @InjectMocks
    private IndicadorFinanceiroService indicadorFinanceiroService;

    private Cliente cliente;
    private LocalDate dataReferencia;

    @BeforeEach
    void setUp() {
        cliente = new Cliente();
        cliente.setOpenFinance(false);
        dataReferencia = LocalDate.of(2026, 6, 30);
    }

    @Test
    void deveImpedirProcessamentoConsolidadoSemConsentimento() {
        when(clienteService.buscarPorId(1L)).thenReturn(cliente);

        assertThrows(RequisicaoInvalidaException.class,
                () -> indicadorFinanceiroService.processar(
                        1L, dataReferencia, 30, OrigemDados.CONSOLIDADA));

        verifyNoInteractions(
                transacaoService,
                calculadoraIndicadoresAdapter,
                indicadorFinanceiroRepository
        );
    }

    @Test
    void deveImpedirConsultaConsolidadaSemConsentimento() {
        when(clienteService.buscarPorId(1L)).thenReturn(cliente);

        assertThrows(RequisicaoInvalidaException.class,
                () -> indicadorFinanceiroService.consultar(
                        1L, dataReferencia, 30, OrigemDados.CONSOLIDADA));

        verifyNoInteractions(indicadorFinanceiroRepository);
    }

    @Test
    void deveRejeitarPeriodoInvalido() {
        when(clienteService.buscarPorId(1L)).thenReturn(cliente);

        assertThrows(RequisicaoInvalidaException.class,
                () -> indicadorFinanceiroService.processar(
                        1L, dataReferencia, 60, OrigemDados.PAGBANK));

        verifyNoInteractions(
                transacaoService,
                calculadoraIndicadoresAdapter,
                indicadorFinanceiroRepository
        );
    }

    @Test
    void persisteIndicadoresIndisponiveisComStatusDeDadosInsuficientes() {
        Cliente cliente = mock(Cliente.class);
        when(cliente.getId()).thenReturn(1L);
        when(clienteService.buscarPorId(1L)).thenReturn(cliente);
        when(indicadorFinanceiroRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                        1L, dataReferencia, 30, OrigemDados.PAGBANK))
                .thenReturn(Optional.empty());
        when(indicadorFinanceiroRepository.save(any(IndicadorFinanceiro.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        IndicadoresResponse resposta = new IndicadoresResponse(
                1L, dataReferencia, 30,
                null, null, null, null, null, null, null, null, null,
                null, null, null, null, null, null, null, null
        );

        IndicadorFinanceiro resultado = indicadorFinanceiroService.persistir(
                1L, dataReferencia, 30, OrigemDados.PAGBANK, resposta);

        assertEquals(StatusResultado.DADOS_INSUFICIENTES, resultado.getStatus());
        assertNull(resultado.getEntradas());
        assertNull(resultado.getFrequenciaTransacional());
        verify(indicadorFinanceiroRepository).save(any(IndicadorFinanceiro.class));
    }
}
