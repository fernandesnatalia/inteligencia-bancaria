package br.com.inteligencia.service;

import br.com.inteligencia.model.CategoriaRisco;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.util.Map;
import static br.com.inteligencia.model.StatusCriterio.CONFIRMADO;
import static br.com.inteligencia.model.StatusCriterio.INDETERMINADO;
import static br.com.inteligencia.model.StatusCriterio.NAO_CONFIRMADO;
import static org.junit.jupiter.api.Assertions.assertEquals;

class OportunidadeServiceTest {

    private final OportunidadeService service =
            new OportunidadeService(new RiscoFinanceiroService());

    @Test
    void deveIdentificarOrganizacaoFinanceira() {
        assertEquals(CONFIRMADO, service.avaliarOrganizacaoFinanceira(
                valor("-100"), valor("-200"), null
        ));

        assertEquals(CONFIRMADO, service.avaliarOrganizacaoFinanceira(
                null, null, valor("100")
        ));

        assertEquals(NAO_CONFIRMADO, service.avaliarOrganizacaoFinanceira(
                valor("100"), valor("200"), valor("99.99")
        ));

        assertEquals(INDETERMINADO, service.avaliarOrganizacaoFinanceira(
                null, null, valor("80")
        ));
    }

    @Test
    void deveIdentificarCentralizacaoBancaria() {
        assertEquals(CONFIRMADO, service.avaliarCentralizacaoBancaria(
                true, true, valor("1000"),
                Map.of("PAGBANK", valor("49.99"), "Banco B", valor("50.01"))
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
    void deveExigirDadosConsolidadosParaCentralizacao() {
        assertEquals(INDETERMINADO, service.avaliarCentralizacaoBancaria(
                true, false, valor("1000"),
                Map.of("PagBank", valor("40"), "Banco B", valor("60"))
        ));
    }

    @Test
    void deveExigirSaldoPositivoParaCentralizacao() {
        assertEquals(INDETERMINADO, service.avaliarCentralizacaoBancaria(
                true, true, valor("0"),
                Map.of("PagBank", valor("40"), "Banco B", valor("60"))
        ));
    }

    @Test
    void deveExigirParticipacaoDePeloMenosDuasInstituicoes() {
        assertEquals(INDETERMINADO, service.avaliarCentralizacaoBancaria(
                true, true, valor("1000"),
                Map.of("PagBank", valor("100"))
        ));
    }

    @Test
    void deveExigirParticipacaoPagBank() {
        assertEquals(INDETERMINADO, service.avaliarCentralizacaoBancaria(
                true, true, valor("1000"),
                Map.of("Banco A", valor("40"), "Banco B", valor("60"))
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
    void deveAceitarDistribuicaoDentroDaTolerancia() {
        assertEquals(CONFIRMADO, service.avaliarCentralizacaoBancaria(
                true, true, valor("1000"),
                Map.of("PagBank", valor("40"), "Banco B", valor("59.90"))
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

        assertEquals(NAO_CONFIRMADO, service.avaliarCrescimentoCapacidadeFinanceira(
                valor("20"), valor("1000"), valor("-500"), valor("25")
        ));

        assertEquals(INDETERMINADO, service.avaliarCrescimentoCapacidadeFinanceira(
                valor("20"), valor("0"), valor("500"), valor("25")
        ));

        assertEquals(INDETERMINADO, service.avaliarCrescimentoCapacidadeFinanceira(
                null, valor("1000"), valor("500"), valor("25")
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

        assertEquals(NAO_CONFIRMADO, service.avaliarFormacaoReservas(
                valor("500"), valor("-300"), valor("20"), valor("1000")
        ));

        assertEquals(INDETERMINADO, service.avaliarFormacaoReservas(
                valor("500"), null, valor("20"), valor("1000")
        ));
    }

    @Test
    void deveIdentificarAcompanhamentoPreventivo() {
        assertEquals(CONFIRMADO, service.avaliarAcompanhamentoPreventivo(CategoriaRisco.ALTO, null));
        assertEquals(CONFIRMADO, service.avaliarAcompanhamentoPreventivo(CategoriaRisco.MODERADO, valor("-100")));
        assertEquals(NAO_CONFIRMADO, service.avaliarAcompanhamentoPreventivo(CategoriaRisco.MODERADO, valor("0")));
        assertEquals(NAO_CONFIRMADO, service.avaliarAcompanhamentoPreventivo(CategoriaRisco.BAIXO, null));
        assertEquals(INDETERMINADO, service.avaliarAcompanhamentoPreventivo(CategoriaRisco.MODERADO, null));
        assertEquals(INDETERMINADO, service.avaliarAcompanhamentoPreventivo(CategoriaRisco.INDETERMINADO, null));
    }

    private BigDecimal valor(String valor) {
        return new BigDecimal(valor);
    }
}