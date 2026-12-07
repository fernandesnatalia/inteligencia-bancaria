package br.com.inteligencia.repository;

import br.com.inteligencia.model.ContaBancaria;
import br.com.inteligencia.model.InstituicaoFinanceira;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ContaBancariaRepository extends JpaRepository<ContaBancaria, Long> {

    Optional<ContaBancaria> findByInstituicaoFinanceiraAndNumeroConta(
            InstituicaoFinanceira instituicaoFinanceira, String numeroConta);

    boolean existsByInstituicaoFinanceiraAndNumeroConta(
            InstituicaoFinanceira instituicaoFinanceira, String numeroConta);

    List<ContaBancaria> findByCliente_Id(Long clienteId);

    List<ContaBancaria> findByCliente_IdAndInstituicaoFinanceira(
            Long clienteId, InstituicaoFinanceira instituicaoFinanceira);
}