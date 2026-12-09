package br.com.inteligencia.service;

import br.com.inteligencia.dto.AvaliacaoFraudeResponse;
import br.com.inteligencia.dto.integration.FraudeRequest;
import br.com.inteligencia.dto.integration.FraudeResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.integration.ClassificadorFraudeAdapter;
import br.com.inteligencia.model.AvaliacaoFraude;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.ContaBancaria;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.model.Transacao;
import br.com.inteligencia.repository.AvaliacaoFraudeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AvaliacaoFraudeServiceTest {

    @Mock
    private TransacaoService transacaoService;

    @Mock
    private ClassificadorFraudeAdapter classificadorFraudeAdapter;

    @Mock
    private AvaliacaoFraudeRepository avaliacaoFraudeRepository;

    @InjectMocks
    private AvaliacaoFraudeService avaliacaoFraudeService;

    private Transacao transacao;

    @BeforeEach
    void setUp() {
        Cliente cliente = new Cliente();
        ReflectionTestUtils.setField(cliente, "id", 1L);
        cliente.setIdade(35);

        ContaBancaria conta = new ContaBancaria();
        conta.setCliente(cliente);
        conta.setTipoConta("corrente");
        conta.setInstituicaoFinanceira(InstituicaoFinanceira.PAGBANK);

        transacao = new Transacao();
        ReflectionTestUtils.setField(transacao, "id", 1L);
        transacao.setContaBancaria(conta);
        transacao.setInstituicaoOrigem(InstituicaoFinanceira.PAGBANK);
        transacao.setDataHora(LocalDateTime.of(2026, 6, 15, 14, 30));
    }

    @Test
    void devePersistirAvaliacaoProcessada() {
        FraudeResponse resposta = new FraudeResponse(
                1L, "AVALIADA", true,
                new BigDecimal("0.85"), null, "fraude-retreinado-v1");

        when(transacaoService.buscarPorId(1L)).thenReturn(transacao);
        when(classificadorFraudeAdapter.prever(any(FraudeRequest.class))).thenReturn(resposta);
        when(avaliacaoFraudeRepository.findByTransacao_Id(1L)).thenReturn(Optional.empty());
        when(avaliacaoFraudeRepository.save(any(AvaliacaoFraude.class))).thenAnswer(
                invocation -> invocation.getArgument(0));

        AvaliacaoFraudeResponse resultado = avaliacaoFraudeService.processar(1L);

        assertEquals(StatusResultado.PROCESSADO, resultado.status());
        assertEquals(Boolean.TRUE, resultado.suspeita());
        assertEquals(new BigDecimal("0.85"), resultado.score());
        assertEquals("fraude-retreinado-v1", resultado.versaoModelo());

        verify(avaliacaoFraudeRepository).save(any(AvaliacaoFraude.class));
    }

    @Test
    void devePersistirTransacaoNaoAvaliada() {
        FraudeResponse resposta = new FraudeResponse(
                1L, "NAO_AVALIADA", null, null,
                "Combinação transacional incompatível",
                "fraude-retreinado-v1");

        when(transacaoService.buscarPorId(1L)).thenReturn(transacao);
        when(classificadorFraudeAdapter.prever(any(FraudeRequest.class))).thenReturn(resposta);
        when(avaliacaoFraudeRepository.findByTransacao_Id(1L)).thenReturn(Optional.empty());
        when(avaliacaoFraudeRepository.save(any(AvaliacaoFraude.class))).thenAnswer(
                invocation -> invocation.getArgument(0));

        AvaliacaoFraudeResponse resultado = avaliacaoFraudeService.processar(1L);

        assertEquals(StatusResultado.NAO_AVALIADO, resultado.status());
        assertNull(resultado.suspeita());
        assertNull(resultado.score());
        assertEquals("Combinação transacional incompatível", resultado.motivo());
    }

    @Test
    void deveAtualizarAvaliacaoExistente() {
        AvaliacaoFraude avaliacao = new AvaliacaoFraude();
        ReflectionTestUtils.setField(avaliacao, "id", 10L);

        FraudeResponse resposta = new FraudeResponse(
                1L, "AVALIADA", false,
                new BigDecimal("0.10"), null, "fraude-retreinado-v1");

        when(transacaoService.buscarPorId(1L)).thenReturn(transacao);
        when(classificadorFraudeAdapter.prever(any(FraudeRequest.class))).thenReturn(resposta);
        when(avaliacaoFraudeRepository.findByTransacao_Id(1L)).thenReturn(Optional.of(avaliacao));
        when(avaliacaoFraudeRepository.save(avaliacao)).thenReturn(avaliacao);

        AvaliacaoFraudeResponse resultado = avaliacaoFraudeService.processar(1L);

        assertEquals(10L, resultado.id());
        assertEquals(Boolean.FALSE, resultado.suspeita());

        verify(avaliacaoFraudeRepository).save(avaliacao);
    }

    @Test
    void deveImpedirProcessamentoDeTransacaoInacessivel() {
        when(transacaoService.buscarPorId(1L)).thenThrow(new NaoEncontradoException("Transação não encontrada."));

        assertThrows(NaoEncontradoException.class, () -> avaliacaoFraudeService.processar(1L));

        verifyNoInteractions(classificadorFraudeAdapter);
        verifyNoInteractions(avaliacaoFraudeRepository);
    }

    @Test
    void deveRejeitarResultadoDeOutraTransacao() {
        FraudeResponse resposta = new FraudeResponse(
                2L, "AVALIADA", false,
                new BigDecimal("0.10"), null, "fraude-retreinado-v1");

        when(transacaoService.buscarPorId(1L)).thenReturn(transacao);
        when(classificadorFraudeAdapter.prever(any(FraudeRequest.class))).thenReturn(resposta);

        assertThrows(ServicoIndisponivelException.class, () -> avaliacaoFraudeService.processar(1L));

        verify(avaliacaoFraudeRepository, never()).save(any());
    }

    @Test
    void deveImpedirPersistenciaQuandoPythonFalhar() {
        when(transacaoService.buscarPorId(1L)).thenReturn(transacao);
        when(classificadorFraudeAdapter.prever(any(FraudeRequest.class))).thenThrow(new ServicoIndisponivelException("Serviço indisponível."));

        assertThrows(ServicoIndisponivelException.class, () -> avaliacaoFraudeService.processar(1L));

        verify(avaliacaoFraudeRepository, never()).save(any());
    }

    @Test
    void deveConsultarAvaliacaoPersistida() {
        AvaliacaoFraude avaliacao = new AvaliacaoFraude();
        avaliacao.setTransacao(transacao);
        avaliacao.setStatus(StatusResultado.PROCESSADO);
        avaliacao.setSuspeita(false);
        avaliacao.setScore(new BigDecimal("0.10"));

        when(transacaoService.buscarPorId(1L)).thenReturn(transacao);
        when(avaliacaoFraudeRepository.findByTransacao_Id(1L)).thenReturn(Optional.of(avaliacao));

        AvaliacaoFraudeResponse resultado = avaliacaoFraudeService.consultar(1L);

        assertEquals(StatusResultado.PROCESSADO, resultado.status());
        assertEquals(Boolean.FALSE, resultado.suspeita());

        verifyNoInteractions(classificadorFraudeAdapter);
    }

    @Test
    void deveImpedirConsultaDeAvaliacaoInacessivel() {
        when(transacaoService.buscarPorId(1L)).thenThrow(new NaoEncontradoException("Transação não encontrada."));

        assertThrows(NaoEncontradoException.class, () -> avaliacaoFraudeService.consultar(1L));

        verifyNoInteractions(avaliacaoFraudeRepository);
    }

    @Test
    void deveRetornarErroQuandoAvaliacaoNaoExistir() {
        when(transacaoService.buscarPorId(1L)).thenReturn(transacao);
        when(avaliacaoFraudeRepository.findByTransacao_Id(1L)).thenReturn(Optional.empty());

        assertThrows(NaoEncontradoException.class, () -> avaliacaoFraudeService.consultar(1L));
    }
}