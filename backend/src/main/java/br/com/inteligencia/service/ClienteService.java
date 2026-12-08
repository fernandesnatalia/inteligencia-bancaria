package br.com.inteligencia.service;

import br.com.inteligencia.exception.ConflitoException;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.dto.ClienteResponse;
import br.com.inteligencia.dto.ConsentimentoRequest;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.repository.ClienteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
public class ClienteService {

    private final ClienteRepository clienteRepository;

    public ClienteService(ClienteRepository clienteRepository) {
        this.clienteRepository = clienteRepository;
    }

    @Transactional
    public Cliente cadastrar(Cliente cliente) {
        if (clienteRepository.existsByIdCliente(cliente.getIdCliente())) {
            throw new ConflitoException("Já existe um cliente com esse identificador.");
        }

        return clienteRepository.save(cliente);
    }

    public Cliente buscarPorId(Long id) {
        return clienteRepository.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Cliente não encontrado."));
    }

    public ClienteResponse consultarPorId(Long id) {
        return ClienteResponse.from(buscarPorId(id));
    }

    public Cliente buscarPorIdCliente(Long idCliente) {
        return clienteRepository.findByIdCliente(idCliente)
                .orElseThrow(() -> new NaoEncontradoException("Cliente não encontrado."));
    }

    public List<ClienteResponse> listar() {
        return clienteRepository.findAll()
                .stream()
                .map(ClienteResponse::from)
                .toList();
    }

    public List<Cliente> listarEntidades() {
        return clienteRepository.findAll();
    }

    @Transactional
    public ClienteResponse atualizarConsentimento(
            Long id, ConsentimentoRequest request
    ) {
        Cliente cliente = buscarPorId(id);
        cliente.setOpenFinance(request.openFinance());
        return ClienteResponse.from(clienteRepository.save(cliente));
    }

    @Transactional
    public Cliente obterOuCadastrar(Cliente cliente) {
        return clienteRepository.findByIdCliente(cliente.getIdCliente())
                .map(existente -> {
                    validarConsistencia(existente, cliente);
                    return existente;
                })
                .orElseGet(() -> cadastrar(cliente));
    }

    private void validarConsistencia(Cliente existente, Cliente recebido) {
        if (!Objects.equals(existente.getNome(), recebido.getNome())
                || !Objects.equals(existente.getIdade(), recebido.getIdade())
                || existente.isOpenFinance() != recebido.isOpenFinance()
                || existente.isPossuiInvestimentos() != recebido.isPossuiInvestimentos()) {

            throw new ConflitoException("Dados inconsistentes para o cliente informado.");
        }
    }
}
