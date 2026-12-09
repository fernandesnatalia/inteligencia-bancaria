package br.com.inteligencia.repository;

import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.SegmentacaoCliente;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface SegmentacaoClienteRepository
        extends JpaRepository<SegmentacaoCliente, Long> {

    Optional<SegmentacaoCliente>
    findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    );

    List<SegmentacaoCliente> findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    );
}