package br.com.inteligencia.service;

import br.com.inteligencia.dto.TransacaoResponse;
import br.com.inteligencia.exception.ConflitoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.ContaBancaria;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.Transacao;
import br.com.inteligencia.repository.TransacaoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TransacaoServiceTest {

    @Mock
    private TransacaoRepository transacaoRepository;

    @Mock
    private ClienteService clienteService;

    @Mock
    private ContaBancariaService contaBancariaService;

    @InjectMocks
    private TransacaoService transacaoService;

    private Cliente cliente;
    private ContaBancaria conta;
    private Transacao transacao;

    @BeforeEach
    void setUp() {
        cliente = new Cliente();
        cliente.setOpenFinance(true);

        conta = new ContaBancaria();
        conta.setCliente(cliente);
        conta.setInstituicaoFinanceira(InstituicaoFinanceira.PAGBANK);

        transacao = new Transacao();
        transacao.setIdTransacao(60001L);
        transacao.setContaBancaria(conta);
        transacao.setInstituicaoOrigem(InstituicaoFinanceira.PAGBANK);
        transacao.setDataHora(LocalDateTime.of(2026, 5, 1, 9, 56));
    }

    @Test
    void deveCadastrarTransacaoComOrigemDaConta() {
        transacao.setInstituicaoOrigem(InstituicaoFinanceira.BANCO2);

        when(contaBancariaService.buscarPorId(1L)).thenReturn(conta);

        when(transacaoRepository.existsByIdTransacaoAndInstituicaoOrigem(
                60001L, InstituicaoFinanceira.PAGBANK)).thenReturn(false);

        when(transacaoRepository.save(transacao)).thenReturn(transacao);

        Transacao resultado = transacaoService.cadastrar(1L, transacao);

        assertSame(conta, resultado.getContaBancaria());
        assertEquals(InstituicaoFinanceira.PAGBANK, resultado.getInstituicaoOrigem());

        verify(transacaoRepository).save(transacao);
    }

    @Test
    void deveImpedirTransacaoDuplicada() {
        when(contaBancariaService.buscarPorId(1L)).thenReturn(conta);

        when(transacaoRepository.existsByIdTransacaoAndInstituicaoOrigem(
                60001L, InstituicaoFinanceira.PAGBANK)).thenReturn(true);

        assertThrows(ConflitoException.class,
                () -> transacaoService.cadastrar(1L, transacao));

        verify(transacaoRepository, never()).save(any());
    }

    @Test
    void deveReutilizarBuscaDaImportacaoAoCadastrarTransacaoNova() {
        when(transacaoRepository.findByIdTransacaoAndInstituicaoOrigem(
                60001L, InstituicaoFinanceira.PAGBANK)).thenReturn(Optional.empty());
        when(transacaoRepository.save(transacao)).thenReturn(transacao);

        Transacao resultado = transacaoService.obterOuCadastrar(conta, transacao);

        assertSame(transacao, resultado);
        assertSame(conta, resultado.getContaBancaria());
        assertEquals(InstituicaoFinanceira.PAGBANK, resultado.getInstituicaoOrigem());
        verify(transacaoRepository, never()).existsByIdTransacaoAndInstituicaoOrigem(
                60001L, InstituicaoFinanceira.PAGBANK);
    }

    @Test
    void deveRestringirTransacoesSemConsentimento() {
        cliente.setOpenFinance(false);

        when(clienteService.buscarPorId(1L)).thenReturn(cliente);

        when(transacaoRepository.findByContaBancaria_Cliente_IdAndInstituicaoOrigem(
                1L, InstituicaoFinanceira.PAGBANK)).thenReturn(List.of(transacao));

        List<Transacao> resultado = transacaoService.listarPorCliente(1L);

        assertEquals(1, resultado.size());
        assertEquals(InstituicaoFinanceira.PAGBANK,
                resultado.get(0).getInstituicaoOrigem());

        verify(transacaoRepository, never()).findByContaBancaria_Cliente_Id(1L);
    }

    @Test
    void devePreservarTransferenciasDoMesmoTitular() {
        transacao.setTransferenciaMesmoTitular(true);

        when(clienteService.buscarPorId(1L)).thenReturn(cliente);
        when(transacaoRepository.findByContaBancaria_Cliente_Id(1L)).thenReturn(
                List.of(transacao));

        List<TransacaoResponse> resultado = transacaoService.consultarPorCliente(1L, null, null);

        assertEquals(1, resultado.size());
        assertTrue(resultado.get(0).transferenciaMesmoTitular());
    }

    @Test
    void deveFiltrarTransacoesPorPeriodo() {
        Transacao foraDoPeriodo = new Transacao();
        foraDoPeriodo.setIdTransacao(60002L);
        foraDoPeriodo.setContaBancaria(conta);
        foraDoPeriodo.setDataHora(LocalDateTime.of(2026, 6, 1, 10, 0));

        when(clienteService.buscarPorId(1L)).thenReturn(cliente);
        when(transacaoRepository.findByContaBancaria_Cliente_Id(1L)).thenReturn(
                List.of(transacao, foraDoPeriodo));

        List<TransacaoResponse> resultado = transacaoService.consultarPorCliente(
                1L,
                LocalDate.of(2026, 5, 1),
                LocalDate.of(2026, 5, 31)
        );

        assertEquals(1, resultado.size());
        assertEquals(60001L, resultado.get(0).idTransacao());
    }

    @Test
    void deveRejeitarPeriodoInvalido() {
        assertThrows(
                RequisicaoInvalidaException.class,
                () -> transacaoService.consultarPorCliente(
                        1L,
                        LocalDate.of(2026, 6, 1),
                        LocalDate.of(2026, 5, 1)
                ));
    }
}
