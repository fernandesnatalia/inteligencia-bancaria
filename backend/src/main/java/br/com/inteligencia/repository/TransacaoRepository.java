package br.com.inteligencia.repository;

import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.Transacao;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface TransacaoRepository extends JpaRepository<Transacao, Long> {

    Optional<Transacao> findByIdTransacaoAndInstituicaoOrigem(
            Long idTransacao, InstituicaoFinanceira instituicaoOrigem);

    boolean existsByIdTransacaoAndInstituicaoOrigem(
            Long idTransacao, InstituicaoFinanceira instituicaoOrigem);

    List<Transacao> findByContaBancaria_Id(Long contaBancariaId);

    List<Transacao> findByContaBancaria_Cliente_Id(Long clienteId);

    List<Transacao> findByContaBancaria_Cliente_IdAndInstituicaoOrigem(
            Long clienteId, InstituicaoFinanceira instituicaoOrigem);

    List<Transacao> findByInstituicaoOrigemAndDataHoraGreaterThanEqualAndDataHoraLessThan(
            InstituicaoFinanceira instituicaoOrigem,
            LocalDateTime inicio,
            LocalDateTime fim
    );
}