package br.com.inteligencia.service;

import br.com.inteligencia.exception.ConflitoException;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.ContaBancaria;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.repository.ContaBancariaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContaBancariaServiceTest {

    @Mock
    private ContaBancariaRepository contaBancariaRepository;

    @Mock
    private ClienteService clienteService;

    @InjectMocks
    private ContaBancariaService contaBancariaService;

    private Cliente cliente;
    private ContaBancaria contaPagBank;
    private ContaBancaria contaExterna;

    @BeforeEach
    void setUp() {
        cliente = new Cliente();
        cliente.setIdCliente(1001L);
        cliente.setOpenFinance(true);

        contaPagBank = new ContaBancaria();
        contaPagBank.setCliente(cliente);
        contaPagBank.setNumeroConta("54677-6");
        contaPagBank.setInstituicaoFinanceira(InstituicaoFinanceira.PAGBANK);

        contaExterna = new ContaBancaria();
        contaExterna.setCliente(cliente);
        contaExterna.setNumeroConta("79717-5");
        contaExterna.setInstituicaoFinanceira(InstituicaoFinanceira.BANCO2);
    }

    @Test
    void deveCadastrarContaVinculadaAoCliente() {
        when(clienteService.buscarPorId(1L)).thenReturn(cliente);

        when(contaBancariaRepository.existsByInstituicaoFinanceiraAndNumeroConta(
                InstituicaoFinanceira.PAGBANK, "54677-6")).thenReturn(false);

        when(contaBancariaRepository.save(contaPagBank)).thenReturn(contaPagBank);

        ContaBancaria resultado = contaBancariaService.cadastrar(1L, contaPagBank);

        assertSame(cliente, resultado.getCliente());
        verify(contaBancariaRepository).save(contaPagBank);
    }

    @Test
    void deveImpedirCadastroDeContaDuplicada() {
        when(clienteService.buscarPorId(1L)).thenReturn(cliente);

        when(contaBancariaRepository.existsByInstituicaoFinanceiraAndNumeroConta(
                InstituicaoFinanceira.PAGBANK, "54677-6")).thenReturn(true);

        assertThrows(ConflitoException.class,
                () -> contaBancariaService.cadastrar(1L, contaPagBank));

        verify(contaBancariaRepository, never()).save(any());
    }

    @Test
    void deveImpedirCadastroSemClienteExistente() {
        when(clienteService.buscarPorId(1L)).thenThrow(
                new NaoEncontradoException("Cliente não encontrado."));

        assertThrows(NaoEncontradoException.class,
                () -> contaBancariaService.cadastrar(1L, contaPagBank));

        verify(contaBancariaRepository, never()).save(any());
    }

    @Test
    void deveListarTodasAsContasComConsentimento() {
        when(clienteService.buscarPorId(1L)).thenReturn(cliente);

        when(contaBancariaRepository.findByCliente_Id(1L)).thenReturn(
                List.of(contaPagBank, contaExterna));

        List<ContaBancaria> resultado = contaBancariaService.listarPorCliente(1L);

        assertEquals(2, resultado.size());
    }

    @Test
    void deveListarSomentePagBankSemConsentimento() {
        cliente.setOpenFinance(false);

        when(clienteService.buscarPorId(1L)).thenReturn(cliente);

        when(contaBancariaRepository.findByCliente_IdAndInstituicaoFinanceira(
                1L, InstituicaoFinanceira.PAGBANK)).thenReturn(List.of(contaPagBank));

        List<ContaBancaria> resultado = contaBancariaService.listarPorCliente(1L);

        assertEquals(1, resultado.size());
        assertEquals(InstituicaoFinanceira.PAGBANK,
                resultado.get(0).getInstituicaoFinanceira());

        verify(contaBancariaRepository, never()).findByCliente_Id(1L);
    }

    @Test
    void deveImpedirConsultaDeContaExternaSemConsentimento() {
        cliente.setOpenFinance(false);

        when(contaBancariaRepository.findById(2L)).thenReturn(Optional.of(contaExterna));

        assertThrows(NaoEncontradoException.class,
                () -> contaBancariaService.buscarPorId(2L));
    }
}