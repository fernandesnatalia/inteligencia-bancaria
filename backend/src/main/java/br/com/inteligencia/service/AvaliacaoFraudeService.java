package br.com.inteligencia.service;

import br.com.inteligencia.dto.AvaliacaoFraudeResponse;
import br.com.inteligencia.dto.integration.FraudeRequest;
import br.com.inteligencia.dto.integration.FraudeResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.integration.ClassificadorFraudeAdapter;
import br.com.inteligencia.model.AvaliacaoFraude;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.model.Transacao;
import br.com.inteligencia.repository.AvaliacaoFraudeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
public class AvaliacaoFraudeService {

    private final TransacaoService transacaoService;
    private final ClassificadorFraudeAdapter classificadorFraudeAdapter;
    private final AvaliacaoFraudeRepository avaliacaoFraudeRepository;

    public AvaliacaoFraudeService(
            TransacaoService transacaoService,
            ClassificadorFraudeAdapter classificadorFraudeAdapter,
            AvaliacaoFraudeRepository avaliacaoFraudeRepository
    ) {
        this.transacaoService = transacaoService;
        this.classificadorFraudeAdapter = classificadorFraudeAdapter;
        this.avaliacaoFraudeRepository = avaliacaoFraudeRepository;
    }

    @Transactional
    public AvaliacaoFraudeResponse processar(Long transacaoId) {
        Transacao transacao = transacaoService.buscarPorId(transacaoId);

        FraudeRequest requisicao = FraudeRequest.from(transacao);

        FraudeResponse resultado = classificadorFraudeAdapter.prever(requisicao);

        return persistir(transacao, resultado);
    }

    @Transactional
    public int processarLote(List<Long> transacaoIds) {
        if (transacaoIds.isEmpty()) {
            return 0;
        }

        List<Transacao> transacoes = transacaoIds.stream()
                .map(transacaoService::buscarPorId)
                .toList();

        List<FraudeRequest> requisicoes = transacoes.stream()
                .map(FraudeRequest::from)
                .toList();

        List<FraudeResponse> resultados =
                classificadorFraudeAdapter.preverLote(requisicoes);

        for (int i = 0; i < transacoes.size(); i++) {
            persistir(transacoes.get(i), resultados.get(i));
        }

        return transacoes.size();
    }

    private AvaliacaoFraudeResponse persistir(
            Transacao transacao,
            FraudeResponse resultado
    ) {
        validarResultado(transacao.getId(), resultado);

        AvaliacaoFraude avaliacao = avaliacaoFraudeRepository
                .findByTransacao_Id(transacao.getId())
                .orElseGet(AvaliacaoFraude::new);

        avaliacao.setTransacao(transacao);
        avaliacao.setSuspeita(resultado.suspeita());
        avaliacao.setScore(resultado.score());
        avaliacao.setMotivo(resultado.motivo());
        avaliacao.setVersaoModelo(resultado.versaoModelo());
        avaliacao.setDataProcessamento(LocalDateTime.now());

        avaliacao.setStatus("AVALIADA".equals(resultado.status())
                ? StatusResultado.PROCESSADO
                : StatusResultado.NAO_AVALIADO);

        return AvaliacaoFraudeResponse.from(
                avaliacaoFraudeRepository.save(avaliacao));
    }

    public AvaliacaoFraudeResponse consultar(Long transacaoId) {
        transacaoService.buscarPorId(transacaoId);

        return avaliacaoFraudeRepository.findByTransacao_Id(transacaoId)
                .map(AvaliacaoFraudeResponse::from)
                .orElseThrow(() -> new NaoEncontradoException("Avaliação de fraude não encontrada."));
    }

    private void validarResultado(Long transacaoId, FraudeResponse resultado) {
        if (resultado == null
                || !Objects.equals(transacaoId, resultado.transacaoId())
                || resultado.versaoModelo() == null
                || resultado.versaoModelo().isBlank()) {
            throw new ServicoIndisponivelException("O detector de fraudes retornou um resultado inválido.");
        }

        if ("AVALIADA".equals(resultado.status())) {
            if (resultado.suspeita() == null
                    || resultado.score() == null
                    || resultado.score().compareTo(BigDecimal.ZERO) < 0
                    || resultado.score().compareTo(BigDecimal.ONE) > 0
                    || resultado.motivo() != null) {
                throw new ServicoIndisponivelException("O detector de fraudes retornou uma avaliação inválida.");
            }

        } else if ("NAO_AVALIADA".equals(resultado.status())) {
            if (resultado.suspeita() != null
                    || resultado.score() != null
                    || resultado.motivo() == null
                    || resultado.motivo().isBlank()) {
                throw new ServicoIndisponivelException("O detector de fraudes retornou um resultado inconsistente.");
            }

        } else {
            throw new ServicoIndisponivelException("O detector de fraudes retornou um status desconhecido.");
        }
    }
}