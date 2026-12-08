package br.com.inteligencia.repository;

import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.ContaBancaria;
import br.com.inteligencia.model.DirecaoTransacao;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.Transacao;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class PersistenciaTest {

    @Autowired
    private ClienteRepository clienteRepository;

    @Autowired
    private ContaBancariaRepository contaBancariaRepository;

    @Autowired
    private TransacaoRepository transacaoRepository;

    @Test
    void devePersistirClienteContaETransacao() {
        Cliente cliente = new Cliente();
        cliente.setIdCliente(1001L);
        cliente.setNome("Ana Martins");
        cliente.setIdade(33);
        cliente.setOpenFinance(true);
        cliente.setPossuiInvestimentos(true);

        clienteRepository.saveAndFlush(cliente);

        ContaBancaria conta = new ContaBancaria();
        conta.setCliente(cliente);
        conta.setNumeroConta("54677-6");
        conta.setInstituicaoFinanceira(InstituicaoFinanceira.PAGBANK);
        conta.setTipoConta("poupanca");

        contaBancariaRepository.saveAndFlush(conta);

        Transacao transacao = new Transacao();
        transacao.setIdTransacao(60001L);
        transacao.setContaBancaria(conta);
        transacao.setInstituicaoOrigem(InstituicaoFinanceira.PAGBANK);
        transacao.setDataHora(LocalDateTime.of(2026, 5, 1, 9, 56));
        transacao.setContaOrigem("54677-6");
        transacao.setContaDestino("79717-5");
        transacao.setTipoTransacao("transferencia");
        transacao.setModalidade("ted");
        transacao.setCategoria("mercado");
        transacao.setDirecao(DirecaoTransacao.SAIDA);
        transacao.setValor(new BigDecimal("127.36"));
        transacao.setSaldoAntes(new BigDecimal("2386.55"));
        transacao.setSaldoDepois(new BigDecimal("2259.19"));
        transacao.setTransferenciaMesmoTitular(false);
        transacao.setDestinoNovo("nao");
        transacao.setIdadeContaDestinoDias(968);
        transacao.setTransacoes24h(1);

        transacaoRepository.saveAndFlush(transacao);

        assertNotNull(cliente.getId());
        assertNotNull(conta.getId());
        assertNotNull(transacao.getId());

        assertTrue(clienteRepository.existsByIdCliente(1001L));

        assertTrue(contaBancariaRepository
                .existsByInstituicaoFinanceiraAndNumeroConta(
                        InstituicaoFinanceira.PAGBANK, "54677-6"));

        assertTrue(transacaoRepository
                .existsByIdTransacaoAndInstituicaoOrigem(
                        60001L, InstituicaoFinanceira.PAGBANK));

        assertEquals(1, contaBancariaRepository
                .findByCliente_Id(cliente.getId()).size());

        assertEquals(1, transacaoRepository
                .findByContaBancaria_Cliente_Id(cliente.getId()).size());
    }
}