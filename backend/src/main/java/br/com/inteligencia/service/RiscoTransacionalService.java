package br.com.inteligencia.service;

import br.com.inteligencia.dto.AvaliacaoFraudeResponse;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.AvaliacaoFraudeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class RiscoTransacionalService {

    private final AvaliacaoFraudeRepository avaliacaoFraudeRepository;

    public RiscoTransacionalService(
            AvaliacaoFraudeRepository avaliacaoFraudeRepository
    ) {
        this.avaliacaoFraudeRepository = avaliacaoFraudeRepository;
    }

    public List<AvaliacaoFraudeResponse> listarAlertas(
            LocalDate inicio,
            LocalDate fim
    ) {
        if (inicio == null || fim == null || inicio.isAfter(fim)) {
            throw new RequisicaoInvalidaException("Período de consulta inválido.");
        }

        return avaliacaoFraudeRepository
                .findBySuspeitaTrueAndStatusAndTransacao_InstituicaoOrigemAndTransacao_DataHoraGreaterThanEqualAndTransacao_DataHoraLessThanOrderByScoreDescIdAsc(
                        StatusResultado.PROCESSADO,
                        InstituicaoFinanceira.PAGBANK,
                        inicio.atStartOfDay(),
                        fim.plusDays(1).atStartOfDay())
                .stream()
                .map(AvaliacaoFraudeResponse::from)
                .toList();
    }
}