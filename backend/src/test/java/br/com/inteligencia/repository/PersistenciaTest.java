package br.com.inteligencia.repository;

import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.ContaBancaria;
import br.com.inteligencia.model.DirecaoTransacao;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.AvaliacaoFinanceira;
import br.com.inteligencia.model.AvaliacaoFraude;
import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.Oportunidade;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.PrevisaoFinanceira;
import br.com.inteligencia.model.SegmentacaoCliente;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.model.Transacao;
//import br.com.inteligencia.model.PerfilAcesso;
//import br.com.inteligencia.model.Usuario;
import br.com.inteligencia.model.RegistroAuditoria;
import jakarta.persistence.EntityManager;
import org.springframework.dao.DataIntegrityViolationException;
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
import static org.junit.jupiter.api.Assertions.assertThrows;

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

    @Autowired
    private IndicadorFinanceiroRepository indicadorFinanceiroRepository;

    @Autowired
    private AvaliacaoFraudeRepository avaliacaoFraudeRepository;

    @Autowired
    private AvaliacaoFinanceiraRepository avaliacaoFinanceiraRepository;

    @Autowired
    private OportunidadeRepository oportunidadeRepository;

    @Autowired
    private PrevisaoFinanceiraRepository previsaoFinanceiraRepository;

    @Autowired
    private SegmentacaoClienteRepository segmentacaoClienteRepository;

//    @Autowired
//    private UsuarioRepository usuarioRepository;

    @Autowired
    private RegistroAuditoriaRepository registroAuditoriaRepository;

    @Autowired
    private EntityManager entityManager;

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

    @Test
    void devePersistirResultadosAnaliticosERecarregaLosDoBanco() {
        Cliente cliente = novoCliente(2001L);
        clienteRepository.saveAndFlush(cliente);

        IndicadorFinanceiro indicador = novoResultado(new IndicadorFinanceiro(), cliente);
        indicador.setEntradas(new BigDecimal("2500.00"));
        indicador.setSaidas(new BigDecimal("1800.00"));
        indicador.getDistribuicaoDespesas().put("moradia", new BigDecimal("0.40"));
        indicador.getDistribuicaoRecursosInstituicao()
                .put("PAGBANK", new BigDecimal("1200.00"));
        indicadorFinanceiroRepository.save(indicador);

        AvaliacaoFinanceira avaliacaoFinanceira = novoResultado(new AvaliacaoFinanceira(), cliente);
        avaliacaoFinanceira.setClassificacao("indeterminada");
        avaliacaoFinanceira.getEvidencias().add("historico insuficiente");
        avaliacaoFinanceiraRepository.save(avaliacaoFinanceira);

        Oportunidade oportunidade = novoResultado(new Oportunidade(), cliente);
        oportunidade.setCategoria("centralizacao_bancaria");
        oportunidade.setPrioridadeComercial("baixa");
        oportunidade.getEvidencias().add("recursos em outras instituições");
        oportunidadeRepository.save(oportunidade);

        PrevisaoFinanceira previsao = novoResultado(new PrevisaoFinanceira(), cliente);
        previsao.setHorizonteDias(30);
        previsao.setResultadoFinanceiroPrevisto(new BigDecimal("700.00"));
        previsaoFinanceiraRepository.save(previsao);

        SegmentacaoCliente segmentacao = novoResultado(new SegmentacaoCliente(), cliente);
        segmentacao.setCluster(2);
        segmentacao.setSegmento("equilibrado");
        segmentacaoClienteRepository.save(segmentacao);

        ContaBancaria conta = new ContaBancaria();
        conta.setCliente(cliente);
        conta.setNumeroConta("12001-0");
        conta.setInstituicaoFinanceira(InstituicaoFinanceira.PAGBANK);
        conta.setTipoConta("corrente");
        contaBancariaRepository.saveAndFlush(conta);

        Transacao transacao = new Transacao();
        transacao.setIdTransacao(62001L);
        transacao.setContaBancaria(conta);
        transacao.setInstituicaoOrigem(InstituicaoFinanceira.PAGBANK);
        transacao.setDataHora(LocalDateTime.of(2026, 5, 2, 10, 0));
        transacao.setTipoTransacao("compra");
        transacao.setDirecao(DirecaoTransacao.SAIDA);
        transacao.setValor(new BigDecimal("25.00"));
        transacao.setSaldoAntes(new BigDecimal("100.00"));
        transacao.setSaldoDepois(new BigDecimal("75.00"));
        transacaoRepository.saveAndFlush(transacao);

        AvaliacaoFraude fraude = new AvaliacaoFraude();
        fraude.setTransacao(transacao);
        fraude.setSuspeita(false);
        fraude.setScore(new BigDecimal("0.12000000"));
        fraude.setVersaoModelo("teste-1");
        fraude.setDataProcessamento(LocalDateTime.of(2026, 5, 2, 10, 1));
        fraude.setStatus(StatusResultado.PROCESSADO);
        avaliacaoFraudeRepository.save(fraude);

        entityManager.flush();
        entityManager.clear();

        IndicadorFinanceiro indicadorLido = indicadorFinanceiroRepository.findById(indicador.getId())
                .orElseThrow();
        assertEquals(new BigDecimal("2500.0000"), indicadorLido.getEntradas());
        assertEquals(new BigDecimal("0.40000000"),
                indicadorLido.getDistribuicaoDespesas().get("moradia"));
        assertEquals(new BigDecimal("1200.00000000"),
                indicadorLido.getDistribuicaoRecursosInstituicao().get("PAGBANK"));
        assertEquals("historico insuficiente", avaliacaoFinanceiraRepository
                .findById(avaliacaoFinanceira.getId()).orElseThrow().getEvidencias().getFirst());
        assertEquals("centralizacao_bancaria", oportunidadeRepository
                .findById(oportunidade.getId()).orElseThrow().getCategoria());
        assertEquals(30, previsaoFinanceiraRepository
                .findById(previsao.getId()).orElseThrow().getHorizonteDias());
        assertEquals("equilibrado", segmentacaoClienteRepository
                .findById(segmentacao.getId()).orElseThrow().getSegmento());
        assertEquals(StatusResultado.PROCESSADO, avaliacaoFraudeRepository
                .findById(fraude.getId()).orElseThrow().getStatus());
    }

    @Test
    void deveImpedirDuasContasComMesmoNumeroNaMesmaInstituicao() {
        Cliente cliente = novoCliente(3001L);
        clienteRepository.saveAndFlush(cliente);

        ContaBancaria primeira = novaConta(cliente, "777-1");
        contaBancariaRepository.saveAndFlush(primeira);

        ContaBancaria duplicada = novaConta(cliente, "777-1");
        assertThrows(DataIntegrityViolationException.class,
                () -> contaBancariaRepository.saveAndFlush(duplicada));
    }

    @Test
    void deveImpedirIdentificadorDeTransacaoDuplicadoNaMesmaOrigem() {
        Cliente cliente = novoCliente(4001L);
        clienteRepository.saveAndFlush(cliente);
        ContaBancaria conta = novaConta(cliente, "888-1");
        contaBancariaRepository.saveAndFlush(conta);

        transacaoRepository.saveAndFlush(novaTransacao(conta, 64001L));
        assertThrows(DataIntegrityViolationException.class,
                () -> transacaoRepository.saveAndFlush(novaTransacao(conta, 64001L)));
    }

//    @Test
//    void devePersistirUsuarioEPerfilDeAcesso() {
//        Usuario usuario = usuarioRepository.saveAndFlush(new Usuario(
//                "analista-persistencia", "hash-de-teste", PerfilAcesso.ANALISTA_DE_RISCOS));
//        entityManager.clear();
//
//        Usuario usuarioLido = usuarioRepository.findByUsuario("analista-persistencia")
//                .orElseThrow();
//        assertEquals(usuario.getId(), usuarioLido.getId());
//        assertEquals(PerfilAcesso.ANALISTA_DE_RISCOS, usuarioLido.getPerfil());
//        assertEquals("hash-de-teste", usuarioLido.getPassword());
//    }

    @Test
    void devePersistirRegistroDeAuditoria() {
        RegistroAuditoria registro = registroAuditoriaRepository.saveAndFlush(
                new RegistroAuditoria("analista", "PATCH", "/api/clientes/1/consentimento",
                        200, LocalDateTime.of(2026, 5, 2, 12, 30)));
        entityManager.clear();

        RegistroAuditoria registroLido = registroAuditoriaRepository.findById(registro.getId())
                .orElseThrow();
        assertEquals("analista", registroLido.getUsuario());
        assertEquals("PATCH", registroLido.getOperacao());
        assertEquals(200, registroLido.getStatusHttp());
    }

    private Cliente novoCliente(Long idCliente) {
        Cliente cliente = new Cliente();
        cliente.setIdCliente(idCliente);
        cliente.setNome("Cliente de teste");
        cliente.setIdade(30);
        cliente.setOpenFinance(false);
        cliente.setPossuiInvestimentos(false);
        return cliente;
    }

    private <T extends br.com.inteligencia.model.ResultadoAnalitico> T novoResultado(
            T resultado, Cliente cliente) {
        resultado.setCliente(cliente);
        resultado.setDataReferencia(java.time.LocalDate.of(2026, 5, 2));
        resultado.setPeriodoDias(30);
        resultado.setOrigemDados(OrigemDados.PAGBANK);
        resultado.setDataProcessamento(LocalDateTime.of(2026, 5, 2, 11, 0));
        resultado.setStatus(StatusResultado.PROCESSADO);
        resultado.setVersaoModelo("teste-1");
        return resultado;
    }

    private ContaBancaria novaConta(Cliente cliente, String numero) {
        ContaBancaria conta = new ContaBancaria();
        conta.setCliente(cliente);
        conta.setNumeroConta(numero);
        conta.setInstituicaoFinanceira(InstituicaoFinanceira.PAGBANK);
        conta.setTipoConta("corrente");
        return conta;
    }

    private Transacao novaTransacao(ContaBancaria conta, Long idTransacao) {
        Transacao transacao = new Transacao();
        transacao.setIdTransacao(idTransacao);
        transacao.setContaBancaria(conta);
        transacao.setInstituicaoOrigem(InstituicaoFinanceira.PAGBANK);
        transacao.setDataHora(LocalDateTime.of(2026, 5, 2, 12, 0));
        transacao.setTipoTransacao("compra");
        transacao.setDirecao(DirecaoTransacao.SAIDA);
        transacao.setValor(BigDecimal.ONE);
        transacao.setSaldoAntes(BigDecimal.TEN);
        transacao.setSaldoDepois(new BigDecimal("9.00"));
        return transacao;
    }
}
