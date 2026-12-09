package br.com.inteligencia.service;

import br.com.inteligencia.kriterion.*;
import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.Prioridade;
import br.com.inteligencia.model.TipoOportunidade;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import static br.com.inteligencia.model.StatusCriterio.CONFIRMADO;
import static br.com.inteligencia.model.StatusCriterio.INDETERMINADO;
import static br.com.inteligencia.model.StatusCriterio.NAO_CONFIRMADO;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class KriterionServiceTest {

    private final RiscoFinanceiroService service = new RiscoFinanceiroService();

    @Test
    void deveClassificarTransacaoNormal() {
        Assertions.assertEquals(RiscoTransacional.NORMAL, service.avaliarRiscoTransacional(valor("0.49")));
    }

    @Test
    void deveClassificarTransacaoSuspeitaNoLimiar() {
        assertEquals(RiscoTransacional.SUSPEITA, service.avaliarRiscoTransacional(valor("0.5")));
    }

    @Test
    void deveClassificarTransacaoNaoAvaliada() {
        assertEquals(RiscoTransacional.NAO_AVALIADA, service.avaliarRiscoTransacional(null));
    }

    @Test
    void deveRejeitarScoreInvalido() {
        assertThrows(IllegalArgumentException.class, () -> service.avaliarRiscoTransacional(valor("-0.1")));
        assertThrows(IllegalArgumentException.class, () -> service.avaliarRiscoTransacional(valor("1.1")));
    }

    @Test
    void deveIdentificarDeficitRecorrente() {
        assertEquals(CONFIRMADO, service.avaliarDeficitRecorrente(valor("-100"), valor("-50")));
        assertEquals(NAO_CONFIRMADO, service.avaliarDeficitRecorrente(valor("-100"), valor("50")));
        assertEquals(INDETERMINADO, service.avaliarDeficitRecorrente(valor("-100"), null));
    }

    @Test
    void deveAvaliarReducaoEntradasNoLimiar() {
        assertEquals(CONFIRMADO, service.avaliarReducaoEntradas(valor("-20")));
        assertEquals(NAO_CONFIRMADO, service.avaliarReducaoEntradas(valor("-19.99")));
        assertEquals(INDETERMINADO, service.avaliarReducaoEntradas(null));
    }

    @Test
    void deveAvaliarCrescimentoDespesasNoLimiar() {
        assertEquals(CONFIRMADO, service.avaliarCrescimentoDespesas(valor("20")));
        assertEquals(NAO_CONFIRMADO, service.avaliarCrescimentoDespesas(valor("19.99")));
        assertEquals(INDETERMINADO, service.avaliarCrescimentoDespesas(null));
    }

    @Test
    void deveAvaliarReducaoSaldo() {
        assertEquals(CONFIRMADO, service.avaliarReducaoSaldo(valor("500"), valor("1000")));
        assertEquals(NAO_CONFIRMADO, service.avaliarReducaoSaldo(valor("500"), valor("500")));
        assertEquals(INDETERMINADO, service.avaliarReducaoSaldo(null, valor("500")));
    }

    @Test
    void deveAvaliarComprometimentoComoUmaDimensao() {
        assertEquals(CONFIRMADO, service.avaliarComprometimento(valor("100"), valor("30")));
        assertEquals(CONFIRMADO, service.avaliarComprometimento(valor("100"), null));
        assertEquals(NAO_CONFIRMADO, service.avaliarComprometimento(valor("99.99"), valor("29.99")));
        assertEquals(INDETERMINADO, service.avaliarComprometimento(valor("80"), null));
    }

    @Test
    void deveAvaliarInstabilidadeNoLimiar() {
        assertEquals(CONFIRMADO, service.avaliarInstabilidade(valor("100")));
        assertEquals(NAO_CONFIRMADO, service.avaliarInstabilidade(valor("99.99")));
        assertEquals(INDETERMINADO, service.avaliarInstabilidade(null));
    }

    @Test
    void deveAvaliarTendenciaPreditiva() {
        assertEquals(CONFIRMADO, service.avaliarTendenciaPreditiva(valor("-0.01")));
        assertEquals(NAO_CONFIRMADO, service.avaliarTendenciaPreditiva(valor("0")));
        assertEquals(INDETERMINADO, service.avaliarTendenciaPreditiva(null));
    }

    @Test
    void deveClassificarRiscoBaixo() {
        Assertions.assertEquals(CategoriaRisco.BAIXO, service.classificarRisco(List.of(
                NAO_CONFIRMADO, NAO_CONFIRMADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO, NAO_CONFIRMADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO
        )));
    }

    @Test
    void deveClassificarRiscoModeradoComEvidenciaIndeterminada() {
        assertEquals(CategoriaRisco.MODERADO, service.classificarRisco(List.of(
                CONFIRMADO, INDETERMINADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO, NAO_CONFIRMADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO
        )));
    }

    @Test
    void deveClassificarRiscoAltoComEvidenciasIndeterminadas() {
        assertEquals(CategoriaRisco.ALTO, service.classificarRisco(List.of(
                CONFIRMADO, CONFIRMADO, CONFIRMADO,
                INDETERMINADO, INDETERMINADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO
        )));
    }

    @Test
    void deveClassificarRiscoIndeterminado() {
        assertEquals(CategoriaRisco.INDETERMINADO, service.classificarRisco(List.of(
                CONFIRMADO, CONFIRMADO, INDETERMINADO,
                NAO_CONFIRMADO, NAO_CONFIRMADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO
        )));
    }

    @Test
    void naoDeveInterpretarAusenciaDeEvidenciasComoRiscoBaixo() {
        assertEquals(CategoriaRisco.INDETERMINADO, service.classificarRisco(List.of(
                INDETERMINADO, INDETERMINADO, INDETERMINADO,
                INDETERMINADO, INDETERMINADO, INDETERMINADO,
                INDETERMINADO
        )));
    }

    @Test
    void deveRejeitarConjuntoIncompletoDeCriterios() {
        assertThrows(IllegalArgumentException.class, () -> service.classificarRisco(List.of(CONFIRMADO)));
    }

    @Test
    void deveIdentificarOrganizacaoFinanceira() {
        assertEquals(CONFIRMADO, service.avaliarOrganizacaoFinanceira(
                valor("-100"), valor("-200"), null
        ));

        assertEquals(CONFIRMADO, service.avaliarOrganizacaoFinanceira(
                null, null, valor("100")
        ));
    }

    @Test
    void deveIdentificarCentralizacaoBancaria() {
        assertEquals(CONFIRMADO, service.avaliarCentralizacaoBancaria(
                true, true, valor("1000"),
                Map.of("PagBank", valor("49.99"), "Banco B", valor("50.01"))
        ));
    }

    @Test
    void naoDeveIdentificarCentralizacaoNoLimiar() {
        assertEquals(NAO_CONFIRMADO, service.avaliarCentralizacaoBancaria(
                true, true, valor("1000"),
                Map.of("PagBank", valor("50"), "Banco B", valor("50"))
        ));
    }

    @Test
    void deveExigirConsentimentoParaCentralizacao() {
        assertEquals(INDETERMINADO, service.avaliarCentralizacaoBancaria(
                false, true, valor("1000"),
                Map.of("PagBank", valor("40"), "Banco B", valor("60"))
        ));
    }

    @Test
    void deveRejeitarDistribuicaoInvalida() {
        assertEquals(INDETERMINADO, service.avaliarCentralizacaoBancaria(
                true, true, valor("1000"),
                Map.of("PagBank", valor("-10"), "Banco B", valor("110"))
        ));

        assertEquals(INDETERMINADO, service.avaliarCentralizacaoBancaria(
                true, true, valor("1000"),
                Map.of("PagBank", valor("40"), "Banco B", valor("40"))
        ));
    }

    @Test
    void deveExigirDadosConsolidadosParaCentralizacao() {
        assertEquals(INDETERMINADO, service.avaliarCentralizacaoBancaria(
                true, false, valor("1000"),
                Map.of("PagBank", valor("40"), "Banco B", valor("60"))
        ));
    }

    @Test
    void deveIdentificarCrescimentoCapacidadeFinanceira() {
        assertEquals(CONFIRMADO, service.avaliarCrescimentoCapacidadeFinanceira(
                valor("20"), valor("1000"), valor("500"), valor("25")
        ));

        assertEquals(NAO_CONFIRMADO, service.avaliarCrescimentoCapacidadeFinanceira(
                valor("19.99"), valor("1000"), valor("500"), valor("25")
        ));

        assertEquals(INDETERMINADO, service.avaliarCrescimentoCapacidadeFinanceira(
                valor("20"), valor("0"), valor("500"), valor("25")
        ));
    }

    @Test
    void deveIdentificarFormacaoReservas() {
        assertEquals(CONFIRMADO, service.avaliarFormacaoReservas(
                valor("500"), valor("300"), valor("20"), valor("1000")
        ));

        assertEquals(NAO_CONFIRMADO, service.avaliarFormacaoReservas(
                valor("500"), valor("300"), valor("19.99"), valor("1000")
        ));

        assertEquals(INDETERMINADO, service.avaliarFormacaoReservas(
                valor("500"), null, valor("20"), valor("1000")
        ));
    }

    @Test
    void deveIdentificarAcompanhamentoPreventivo() {
        assertEquals(CONFIRMADO, service.avaliarAcompanhamentoPreventivo(CategoriaRisco.ALTO, null));
        assertEquals(CONFIRMADO, service.avaliarAcompanhamentoPreventivo(CategoriaRisco.MODERADO, valor("-100")));
        assertEquals(NAO_CONFIRMADO, service.avaliarAcompanhamentoPreventivo(CategoriaRisco.MODERADO, valor("100")));
        assertEquals(INDETERMINADO, service.avaliarAcompanhamentoPreventivo(CategoriaRisco.MODERADO, null));
    }

    @Test
    void deveClassificarPrioridadePreventiva() {
        Assertions.assertEquals(Prioridade.ALTA, service.classificarPrioridadePreventiva(CategoriaRisco.ALTO));
        assertEquals(Prioridade.MEDIA, service.classificarPrioridadePreventiva(CategoriaRisco.MODERADO));
        assertEquals(Prioridade.BAIXA, service.classificarPrioridadePreventiva(CategoriaRisco.BAIXO));
        assertEquals(Prioridade.INDETERMINADA, service.classificarPrioridadePreventiva(CategoriaRisco.INDETERMINADO));
    }

    @Test
    void deveClassificarPrioridadeComercialAlta() {
        assertEquals(Prioridade.ALTA, service.classificarPrioridadeComercial(Map.of(
                TipoOportunidade.CENTRALIZACAO_BANCARIA, CONFIRMADO,
                TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA, CONFIRMADO,
                TipoOportunidade.FORMACAO_RESERVAS, INDETERMINADO
        )));
    }

    @Test
    void deveClassificarPrioridadeComercialMedia() {
        assertEquals(Prioridade.MEDIA, service.classificarPrioridadeComercial(Map.of(
                TipoOportunidade.CENTRALIZACAO_BANCARIA, CONFIRMADO,
                TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA, NAO_CONFIRMADO,
                TipoOportunidade.FORMACAO_RESERVAS, NAO_CONFIRMADO
        )));
    }

    @Test
    void deveClassificarPrioridadeComercialBaixa() {
        assertEquals(Prioridade.BAIXA, service.classificarPrioridadeComercial(Map.of(
                TipoOportunidade.CENTRALIZACAO_BANCARIA, NAO_CONFIRMADO,
                TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA, NAO_CONFIRMADO,
                TipoOportunidade.FORMACAO_RESERVAS, NAO_CONFIRMADO
        )));
    }

    @Test
    void deveClassificarPrioridadeComercialIndeterminada() {
        assertEquals(Prioridade.INDETERMINADA, service.classificarPrioridadeComercial(Map.of(
                TipoOportunidade.CENTRALIZACAO_BANCARIA, CONFIRMADO,
                TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA, INDETERMINADO,
                TipoOportunidade.FORMACAO_RESERVAS, NAO_CONFIRMADO
        )));
    }

    @Test
    void naoDeveContabilizarOportunidadesPreventivasComoComerciais() {
        assertEquals(Prioridade.BAIXA, service.classificarPrioridadeComercial(Map.of(
                TipoOportunidade.CENTRALIZACAO_BANCARIA, NAO_CONFIRMADO,
                TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA, NAO_CONFIRMADO,
                TipoOportunidade.FORMACAO_RESERVAS, NAO_CONFIRMADO,
                TipoOportunidade.ORGANIZACAO_FINANCEIRA, CONFIRMADO,
                TipoOportunidade.ACOMPANHAMENTO_PREVENTIVO, CONFIRMADO
        )));
    }

    @Test
    void deveOrdenarPorPrioridadeEvidenciasEIdentificador() {
        List<RiscoFinanceiroService.ItemPriorizacao> clientes = List.of(
                new RiscoFinanceiroService.ItemPriorizacao(5L, Prioridade.INDETERMINADA, 0),
                new RiscoFinanceiroService.ItemPriorizacao(3L, Prioridade.ALTA, 3),
                new RiscoFinanceiroService.ItemPriorizacao(2L, Prioridade.ALTA, 3),
                new RiscoFinanceiroService.ItemPriorizacao(1L, Prioridade.MEDIA, 2),
                new RiscoFinanceiroService.ItemPriorizacao(4L, Prioridade.ALTA, 4),
                new RiscoFinanceiroService.ItemPriorizacao(6L, Prioridade.BAIXA, 0)
        );

        List<Long> ordenados = clientes.stream()
                .sorted(service.comparadorPrioridade())
                .map(RiscoFinanceiroService.ItemPriorizacao::clienteId)
                .toList();

        assertEquals(List.of(4L, 2L, 3L, 1L, 6L, 5L), ordenados);
    }

    private BigDecimal valor(String valor) {
        return new BigDecimal(valor);
    }
}