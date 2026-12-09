package br.com.inteligencia.repository;

import br.com.inteligencia.model.Oportunidade;
import br.com.inteligencia.model.OrigemDados;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface OportunidadeRepository
        extends JpaRepository<Oportunidade, Long> {

    Optional<Oportunidade>
    findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndCategoria(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados,
            String categoria
    );

    List<Oportunidade> findAllByCliente_IdAndDataReferenciaAndPeriodoDiasOrderByCategoriaAsc(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias
    );

    List<Oportunidade> findAllByDataReferenciaAndPeriodoDias(
            LocalDate dataReferencia,
            Integer periodoDias
    );
}