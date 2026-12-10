package br.com.inteligencia.service;

import br.com.inteligencia.model.CategoriaRisco;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import static br.com.inteligencia.model.StatusCriterio.CONFIRMADO;
import static br.com.inteligencia.model.StatusCriterio.INDETERMINADO;
import static br.com.inteligencia.model.StatusCriterio.NAO_CONFIRMADO;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class RiscoFinanceiroServiceTest {

    private final RiscoFinanceiroService service = new RiscoFinanceiroService();

    @Test
    void deveIdentificarDeficitRecorrente() {
        assertEquals(CONFIRMADO, service.avaliarDeficitRecorrente(valor("-100"), valor("-50")));
        assertEquals(NAO_CONFIRMADO, service.avaliarDeficitRecorrente(valor("-100"), valor("50")));
        assertEquals(NAO_CONFIRMADO, service.avaliarDeficitRecorrente(valor("0"), valor("-50")));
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
        assertEquals(CONFIRMADO, service.avaliarComprometimento(null, valor("30")));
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
        assertEquals(CategoriaRisco.BAIXO, service.classificarRisco(
                NAO_CONFIRMADO, NAO_CONFIRMADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO, NAO_CONFIRMADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO
        ));
    }

    @Test
    void deveClassificarRiscoModeradoComEvidenciaIndeterminada() {
        assertEquals(CategoriaRisco.MODERADO, service.classificarRisco(
                CONFIRMADO, INDETERMINADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO, NAO_CONFIRMADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO
        ));
    }

    @Test
    void deveClassificarRiscoAltoComEvidenciasIndeterminadas() {
        assertEquals(CategoriaRisco.ALTO, service.classificarRisco(
                CONFIRMADO, CONFIRMADO, CONFIRMADO,
                INDETERMINADO, INDETERMINADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO
        ));
    }

    @Test
    void deveClassificarRiscoIndeterminado() {
        assertEquals(CategoriaRisco.INDETERMINADO, service.classificarRisco(
                CONFIRMADO, CONFIRMADO, INDETERMINADO,
                NAO_CONFIRMADO, NAO_CONFIRMADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO
        ));
    }

    @Test
    void naoDeveInterpretarAusenciaDeEvidenciasComoRiscoBaixo() {
        assertEquals(CategoriaRisco.INDETERMINADO, service.classificarRisco(
                INDETERMINADO, INDETERMINADO, INDETERMINADO,
                INDETERMINADO, INDETERMINADO, INDETERMINADO,
                INDETERMINADO
        ));
    }

    @Test
    void deveRejeitarCriterioNulo() {
        assertThrows(IllegalArgumentException.class, () -> service.classificarRisco(
                null, NAO_CONFIRMADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO, NAO_CONFIRMADO, NAO_CONFIRMADO,
                NAO_CONFIRMADO
        ));
    }

    private BigDecimal valor(String valor) {
        return new BigDecimal(valor);
    }
}