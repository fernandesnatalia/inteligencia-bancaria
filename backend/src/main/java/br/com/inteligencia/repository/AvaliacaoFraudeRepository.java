package br.com.inteligencia.repository;

import br.com.inteligencia.model.AvaliacaoFraude;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AvaliacaoFraudeRepository extends JpaRepository<AvaliacaoFraude, Long> {

    Optional<AvaliacaoFraude> findByTransacao_Id(Long transacaoId);
}