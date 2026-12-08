package br.com.inteligencia.service;

import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.integration.CalculadoraIndicadoresAdapter;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.time.LocalDate;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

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
}