package br.com.inteligencia.repository;

import br.com.inteligencia.model.AvaliacaoFinanceira;
import br.com.inteligencia.model.OrigemDados;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AvaliacaoFinanceiraRepository
        extends JpaRepository<AvaliacaoFinanceira, Long> {

    Optional<AvaliacaoFinanceira>
    findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    );

    List<AvaliacaoFinanceira> findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    );
}