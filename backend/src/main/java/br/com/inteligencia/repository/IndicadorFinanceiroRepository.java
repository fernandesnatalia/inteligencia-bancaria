package br.com.inteligencia.repository;

import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.StatusResultado;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface IndicadorFinanceiroRepository
        extends JpaRepository<IndicadorFinanceiro, Long> {

    Optional<IndicadorFinanceiro>
    findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    );

    List<IndicadorFinanceiro> findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    );

    List<IndicadorFinanceiro>
    findByCliente_IdAndOrigemDadosAndPeriodoDiasAndDataReferenciaLessThanEqualOrderByDataReferenciaAsc(
            Long clienteId,
            OrigemDados origemDados,
            Integer periodoDias,
            LocalDate dataReferencia
    );

    Optional<IndicadorFinanceiro>
    findFirstByCliente_IdAndOrigemDadosAndPeriodoDiasAndDataReferenciaLessThanEqualOrderByDataReferenciaDesc(
            Long clienteId,
            OrigemDados origemDados,
            Integer periodoDias,
            LocalDate dataReferencia
    );

    Optional<IndicadorFinanceiro>
    findTopByPeriodoDiasAndOrigemDadosAndStatusInOrderByDataReferenciaDesc(
            Integer periodoDias,
            OrigemDados origemDados,
            List<StatusResultado> status
    );
}