package br.com.inteligencia.repository;

import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.PrevisaoFinanceira;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface PrevisaoFinanceiraRepository
        extends JpaRepository<PrevisaoFinanceira, Long> {

    Optional<PrevisaoFinanceira>
    findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados,
            Integer horizonteDias
    );

    List<PrevisaoFinanceira>
    findAllByDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados,
            Integer horizonteDias
    );
}