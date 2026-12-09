package br.com.inteligencia.service;

import br.com.inteligencia.exception.ConflitoException;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.dto.TransacaoResponse;
import br.com.inteligencia.dto.integration.TransacaoIndicadoresRequest;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.ContaBancaria;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.Transacao;
import br.com.inteligencia.repository.TransacaoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.time.LocalDate;

@Service
@Transactional(readOnly = true)
public class TransacaoService {

    private final TransacaoRepository transacaoRepository;
    private final ClienteService clienteService;
    private final ContaBancariaService contaBancariaService;

    public TransacaoService(
            TransacaoRepository transacaoRepository,
            ClienteService clienteService,
            ContaBancariaService contaBancariaService
    ) {
        this.transacaoRepository = transacaoRepository;
        this.clienteService = clienteService;
        this.contaBancariaService = contaBancariaService;
    }

    @Transactional
    public Transacao cadastrar(Long contaId, Transacao transacao) {
        ContaBancaria conta = contaBancariaService.buscarPorId(contaId);

        return persistir(conta, transacao);
    }

    private Transacao persistir(ContaBancaria conta, Transacao transacao) {
        InstituicaoFinanceira origem = conta.getInstituicaoFinanceira();

        if (transacaoRepository.existsByIdTransacaoAndInstituicaoOrigem(transacao.getIdTransacao(), origem)
        ) {
            throw new ConflitoException("Já existe uma transação com esse identificador e origem.");
        }

        return salvar(conta, transacao);
    }

    private Transacao salvar(ContaBancaria conta, Transacao transacao) {
        transacao.setContaBancaria(conta);
        transacao.setInstituicaoOrigem(conta.getInstituicaoFinanceira());
        return transacaoRepository.save(transacao);
    }

    public Transacao buscarPorId(Long id) {
        Transacao transacao = transacaoRepository.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Transação não encontrada."));

        contaBancariaService.validarConsentimento(transacao.getContaBancaria());

        return transacao;
    }

    public List<Transacao> listarPorConta(Long contaId) {
        contaBancariaService.buscarPorId(contaId);

        return transacaoRepository.findByContaBancaria_Id(contaId);
    }

    public List<Transacao> listarPorCliente(Long clienteId) {
        Cliente cliente = clienteService.buscarPorId(clienteId);

        if (cliente.isOpenFinance()) {
            return transacaoRepository.findByContaBancaria_Cliente_Id(clienteId);
        }

        return transacaoRepository.findByContaBancaria_Cliente_IdAndInstituicaoOrigem(clienteId, InstituicaoFinanceira.PAGBANK);
    }

    @Transactional(readOnly = true)
    public List<TransacaoIndicadoresRequest> listarParaIndicadores(Long clienteId) {
        return listarPorCliente(clienteId).stream()
                .map(TransacaoIndicadoresRequest::from)
                .toList();
    }

    public List<TransacaoResponse> consultarPorCliente(
            Long clienteId, LocalDate inicio, LocalDate fim) {

        if (inicio != null && fim != null && inicio.isAfter(fim)) {
            throw new RequisicaoInvalidaException("A data inicial não pode ser posterior à data final.");
        }

        return listarPorCliente(clienteId)
                .stream()
                .filter(transacao -> inicio == null
                        || !transacao.getDataHora().toLocalDate().isBefore(inicio))
                .filter(transacao -> fim == null
                        || !transacao.getDataHora().toLocalDate().isAfter(fim))
                .map(TransacaoResponse::from)
                .toList();
    }

    @Transactional
    public Transacao obterOuCadastrar(ContaBancaria conta, Transacao transacao) {
        return transacaoRepository.findByIdTransacaoAndInstituicaoOrigem(
                        transacao.getIdTransacao(), conta.getInstituicaoFinanceira())
                .map(existente -> {
                    if (!existente.getContaBancaria().getId().equals(conta.getId())) {
                        throw new ConflitoException("A transação pertence a outra conta bancária.");
                    }

                    return existente;
                })
                .orElseGet(() -> salvar(conta, transacao));
    }
}
