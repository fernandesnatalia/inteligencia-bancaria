package br.com.inteligencia.service;

import br.com.inteligencia.exception.ConflitoException;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.dto.ContaBancariaResponse;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.ContaBancaria;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.repository.ContaBancariaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
public class ContaBancariaService {

    private final ContaBancariaRepository contaBancariaRepository;
    private final ClienteService clienteService;

    public ContaBancariaService(
            ContaBancariaRepository contaBancariaRepository,
            ClienteService clienteService) {

        this.contaBancariaRepository = contaBancariaRepository;
        this.clienteService = clienteService;
    }

    @Transactional
    public ContaBancaria cadastrar(Long clienteId, ContaBancaria conta) {
        Cliente cliente = clienteService.buscarPorId(clienteId);

        if (contaBancariaRepository.existsByInstituicaoFinanceiraAndNumeroConta(
                conta.getInstituicaoFinanceira(), conta.getNumeroConta())) {

            throw new ConflitoException("Já existe uma conta com essa instituição e número.");
        }

        conta.setCliente(cliente);

        return contaBancariaRepository.save(conta);
    }

    public ContaBancaria buscarPorId(Long id) {
        ContaBancaria conta = contaBancariaRepository.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Conta bancária não encontrada."));

        validarConsentimento(conta);

        return conta;
    }

    public List<ContaBancaria> listarPorCliente(Long clienteId) {
        Cliente cliente = clienteService.buscarPorId(clienteId);

        if (cliente.isOpenFinance()) {
            return contaBancariaRepository.findByCliente_Id(clienteId);
        }

        return contaBancariaRepository.findByCliente_IdAndInstituicaoFinanceira(
                clienteId, InstituicaoFinanceira.PAGBANK);
    }

    public List<ContaBancariaResponse> consultarPorCliente(Long clienteId) {
        return listarPorCliente(clienteId)
                .stream()
                .map(ContaBancariaResponse::from)
                .toList();
    }

    public void validarConsentimento(ContaBancaria conta) {
        if (!conta.getCliente().isOpenFinance()
                && conta.getInstituicaoFinanceira() != InstituicaoFinanceira.PAGBANK) {

            throw new NaoEncontradoException("Conta bancária não encontrada.");
        }
    }

    @Transactional
    public ContaBancaria obterOuCadastrar(Long clienteId, ContaBancaria conta) {
        Cliente cliente = clienteService.buscarPorId(clienteId);

        return contaBancariaRepository.findByInstituicaoFinanceiraAndNumeroConta(
                        conta.getInstituicaoFinanceira(), conta.getNumeroConta())
                .map(existente -> {
                    if (!Objects.equals(existente.getCliente().getId(), cliente.getId())
                            || !Objects.equals(existente.getTipoConta(), conta.getTipoConta())) {

                        throw new ConflitoException("Dados inconsistentes para a conta informada.");
                    }

                    return existente;
                })
                .orElseGet(() -> cadastrar(clienteId, conta));
    }
}