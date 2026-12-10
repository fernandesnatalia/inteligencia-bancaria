package br.com.inteligencia.service;

import br.com.inteligencia.dto.ClienteResponse;
import br.com.inteligencia.dto.ConsentimentoRequest;
import br.com.inteligencia.exception.ConflitoException;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.repository.ClienteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ClienteServiceTest {

    @Mock
    private ClienteRepository clienteRepository;

    @InjectMocks
    private ClienteService clienteService;

    private Cliente cliente;

    @BeforeEach
    void setUp() {
        cliente = new Cliente();
        cliente.setIdCliente(1001L);
        cliente.setNome("Ana Martins");
        cliente.setIdade(33);
        cliente.setOpenFinance(true);
        cliente.setPossuiInvestimentos(true);
    }

    @Test
    void deveCadastrarCliente() {
        when(clienteRepository.existsByIdCliente(1001L)).thenReturn(false);
        when(clienteRepository.save(cliente)).thenReturn(cliente);

        Cliente resultado = clienteService.cadastrar(cliente);

        assertSame(cliente, resultado);
        verify(clienteRepository).save(cliente);
    }

    @Test
    void deveImpedirCadastroDuplicado() {
        when(clienteRepository.existsByIdCliente(1001L)).thenReturn(true);

        assertThrows(ConflitoException.class, () -> clienteService.cadastrar(cliente));

        verify(clienteRepository, never()).save(any());
    }

    @Test
    void deveRetornarErroQuandoClienteNaoExiste() {
        when(clienteRepository.findById(1L)).thenReturn(Optional.empty());

        assertThrows(NaoEncontradoException.class, () -> clienteService.buscarPorId(1L));
    }

    @Test
    void deveConsultarCliente() {
        when(clienteRepository.findById(1L)).thenReturn(Optional.of(cliente));

        ClienteResponse resultado = clienteService.consultarPorId(1L);

        assertEquals(1001L, resultado.idCliente());
        assertEquals("Ana Martins", resultado.nome());
    }

    @Test
    void deveRevogarConsentimento() {
        when(clienteRepository.findById(1L)).thenReturn(Optional.of(cliente));
        when(clienteRepository.save(cliente)).thenReturn(cliente);

        ClienteResponse resultado =
                clienteService.atualizarConsentimento(
                        1L, new ConsentimentoRequest(false)
                );

        assertFalse(resultado.openFinance());
        assertFalse(cliente.isOpenFinance());

        verify(clienteRepository).save(cliente);
    }

    @Test
    void deveRejeitarDadosCadastraisInconsistentes() {
        Cliente recebido = new Cliente();
        recebido.setIdCliente(1001L);
        recebido.setNome("Outro Nome");
        recebido.setIdade(33);
        recebido.setOpenFinance(true);
        recebido.setPossuiInvestimentos(true);

        when(clienteRepository.findByIdCliente(1001L)).thenReturn(Optional.of(cliente));

        assertThrows(ConflitoException.class, () -> clienteService.obterOuCadastrar(recebido));

        verify(clienteRepository, never()).save(any());
    }

    @Test
    void devePreservarConsentimentoNaReimportacao() {
        cliente.setOpenFinance(false);

        Cliente recebido = new Cliente();
        recebido.setIdCliente(1001L);
        recebido.setNome("Ana Martins");
        recebido.setIdade(33);
        recebido.setOpenFinance(true);
        recebido.setPossuiInvestimentos(true);

        when(clienteRepository.findByIdCliente(1001L)).thenReturn(Optional.of(cliente));

        Cliente resultado = clienteService.obterOuCadastrar(recebido);

        assertSame(cliente, resultado);
        assertFalse(resultado.isOpenFinance());

        verify(clienteRepository, never()).save(any());
    }
}