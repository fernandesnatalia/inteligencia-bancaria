package br.com.inteligencia.service;

import br.com.inteligencia.dto.ImportacaoResponse;
import br.com.inteligencia.exception.ConflitoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.ContaBancaria;
import br.com.inteligencia.model.DirecaoTransacao;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.Transacao;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import jakarta.persistence.EntityManager;
import java.io.BufferedReader;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.DateTimeException;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

@Service
public class ImportacaoService {

    private static final DateTimeFormatter FORMATO_DATA = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final ClienteService clienteService;
    private final ContaBancariaService contaBancariaService;
    private final TransacaoService transacaoService;
    private final EntityManager entityManager;
    private final String datasetPath;

    private static final int TAMANHO_LOTE = 500;

    public ImportacaoService(
            ClienteService clienteService,
            ContaBancariaService contaBancariaService,
            TransacaoService transacaoService,
            EntityManager entityManager,
            @Value("${dataset.path}") String datasetPath
    ) {
        this.clienteService = clienteService;
        this.contaBancariaService = contaBancariaService;
        this.transacaoService = transacaoService;
        this.entityManager = entityManager;
        this.datasetPath = datasetPath;
    }

    @Transactional
    public ImportacaoResponse importar() {
        int registros = 0;

        Map<Long, Cliente> clientes = new HashMap<>();
        Map<String, ContaBancaria> contas = new HashMap<>();

        try (BufferedReader reader = Files.newBufferedReader(Path.of(datasetPath))) {

            reader.readLine();

            String linha;

            while ((linha = reader.readLine()) != null) {
                String[] dados = linha.split(",", -1);

                if (dados.length != 24) {
                    throw new RequisicaoInvalidaException("Registro inválido na linha " + (registros + 2));
                }

                Cliente cliente = obterCliente(dados, clientes);
                ContaBancaria conta = obterConta(dados, cliente, contas);

                importarTransacao(dados, conta);

                registros++;

                if (registros % TAMANHO_LOTE == 0) {
                    entityManager.flush();
                    entityManager.clear();
                }
            }

        } catch (IOException e) {
            throw new RequisicaoInvalidaException("Não foi possível ler a base financeira.");
        } catch (IllegalArgumentException | DateTimeException e) {
            throw new RequisicaoInvalidaException("Dados inválidos na linha " + (registros + 2));
        }

        return new ImportacaoResponse(registros);
    }

    private Cliente obterCliente(String[] dados, Map<Long, Cliente> clientes) {
        Long idCliente = Long.parseLong(dados[0]);

        Cliente cliente = clientes.computeIfAbsent(idCliente, id -> {
            Cliente novo = new Cliente();
            novo.setIdCliente(id);
            novo.setNome(dados[1]);
            novo.setIdade(Integer.parseInt(dados[2]));
            novo.setOpenFinance("1".equals(dados[3]));
            novo.setPossuiInvestimentos("1".equals(dados[4]));

            return clienteService.obterOuCadastrar(novo);
        });

        if (!Objects.equals(cliente.getNome(), dados[1])
                || !Objects.equals(cliente.getIdade(), Integer.parseInt(dados[2]))
                || cliente.isPossuiInvestimentos() != "1".equals(dados[4])) {

            throw new ConflitoException("Dados inconsistentes para o cliente informado.");
        }

        return cliente;
    }

    private ContaBancaria obterConta(
            String[] dados,
            Cliente cliente,
            Map<String, ContaBancaria> contas
    ) {
        InstituicaoFinanceira instituicao = InstituicaoFinanceira.valueOf(dados[5]);
        String chave = instituicao.name() + ":" + dados[8];

        ContaBancaria conta = contas.computeIfAbsent(chave, numero -> {
            ContaBancaria nova = new ContaBancaria();
            nova.setInstituicaoFinanceira(instituicao);
            nova.setNumeroConta(dados[8]);
            nova.setTipoConta(dados[10]);

            return contaBancariaService.obterOuCadastrar(cliente.getId(), nova);
        });

        if (!Objects.equals(conta.getCliente().getId(), cliente.getId())) {
            throw new ConflitoException("A conta bancária pertence a outro cliente.");
        }

        if (!Objects.equals(conta.getTipoConta(), dados[10])) {
            throw new ConflitoException("Dados inconsistentes para a conta bancária informada.");
        }

        return conta;
    }

    private void importarTransacao(String[] dados, ContaBancaria conta) {
        Transacao transacao = new Transacao();

        transacao.setIdTransacao(Long.parseLong(dados[6]));
        transacao.setDataHora(LocalDateTime.parse(dados[7], FORMATO_DATA));
        transacao.setContaOrigem(dados[9]);
        transacao.setTipoTransacao(dados[11]);
        transacao.setModalidade(dados[12]);
        transacao.setCategoria(dados[13]);
        transacao.setDirecao(DirecaoTransacao.valueOf(dados[14]));
        transacao.setValor(new BigDecimal(dados[15]));
        transacao.setSaldoAntes(new BigDecimal(dados[16]));
        transacao.setSaldoDepois(new BigDecimal(dados[17]));
        transacao.setContaDestino(dados[18]);
        transacao.setTransferenciaMesmoTitular("1".equals(dados[19]));
        transacao.setDestinoNovo(dados[20]);
        transacao.setIdadeContaDestinoDias(Integer.parseInt(dados[21]));
        transacao.setTransacoes24h(Integer.parseInt(dados[22]));

        transacaoService.obterOuCadastrar(conta, transacao);
    }
}
