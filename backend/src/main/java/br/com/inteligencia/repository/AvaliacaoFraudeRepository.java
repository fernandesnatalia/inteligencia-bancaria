package br.com.inteligencia.repository;

import br.com.inteligencia.model.AvaliacaoFraude;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.StatusResultado;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface AvaliacaoFraudeRepository extends JpaRepository<AvaliacaoFraude, Long> {

    Optional<AvaliacaoFraude> findByTransacao_Id(Long transacaoId);

    List<AvaliacaoFraude>
    findBySuspeitaTrueAndStatusAndTransacao_InstituicaoOrigemAndTransacao_DataHoraGreaterThanEqualAndTransacao_DataHoraLessThanOrderByScoreDescIdAsc(
            StatusResultado status,
            InstituicaoFinanceira instituicao,
            LocalDateTime inicio,
            LocalDateTime fim
    );
}