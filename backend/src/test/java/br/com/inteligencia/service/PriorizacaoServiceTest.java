package br.com.inteligencia.service;

import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.Prioridade;
import br.com.inteligencia.model.TipoOportunidade;
import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.Map;
import static br.com.inteligencia.model.StatusCriterio.CONFIRMADO;
import static br.com.inteligencia.model.StatusCriterio.INDETERMINADO;
import static br.com.inteligencia.model.StatusCriterio.NAO_CONFIRMADO;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class PriorizacaoServiceTest {

    private final PriorizacaoService service = new PriorizacaoService();

    @Test
    void deveClassificarPrioridadePreventiva() {
        assertEquals(Prioridade.ALTA, service.classificarPrioridadePreventiva(CategoriaRisco.ALTO));
        assertEquals(Prioridade.MEDIA, service.classificarPrioridadePreventiva(CategoriaRisco.MODERADO));
        assertEquals(Prioridade.BAIXA, service.classificarPrioridadePreventiva(CategoriaRisco.BAIXO));
        assertEquals(Prioridade.INDETERMINADA, service.classificarPrioridadePreventiva(CategoriaRisco.INDETERMINADO));
        assertEquals(Prioridade.INDETERMINADA, service.classificarPrioridadePreventiva(null));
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
    void naoDeveInterpretarAusenciaDeOportunidadesComoPrioridadeBaixa() {
        assertEquals(Prioridade.INDETERMINADA, service.classificarPrioridadeComercial(Map.of()));
        assertEquals(Prioridade.INDETERMINADA, service.classificarPrioridadeComercial(null));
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
    void deveManterPrioridadesIndependentes() {
        Prioridade preventiva = service.classificarPrioridadePreventiva(CategoriaRisco.ALTO);

        Prioridade comercial = service.classificarPrioridadeComercial(Map.of(
                TipoOportunidade.CENTRALIZACAO_BANCARIA, NAO_CONFIRMADO,
                TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA, NAO_CONFIRMADO,
                TipoOportunidade.FORMACAO_RESERVAS, NAO_CONFIRMADO
        ));

        assertEquals(Prioridade.ALTA, preventiva);
        assertEquals(Prioridade.BAIXA, comercial);
    }

    @Test
    void deveOrdenarPorPrioridadeEvidenciasEIdentificador() {
        List<PriorizacaoService.ItemPriorizacao> clientes = List.of(
                new PriorizacaoService.ItemPriorizacao(5L, Prioridade.INDETERMINADA, 0),
                new PriorizacaoService.ItemPriorizacao(3L, Prioridade.ALTA, 3),
                new PriorizacaoService.ItemPriorizacao(2L, Prioridade.ALTA, 3),
                new PriorizacaoService.ItemPriorizacao(1L, Prioridade.MEDIA, 2),
                new PriorizacaoService.ItemPriorizacao(4L, Prioridade.ALTA, 4),
                new PriorizacaoService.ItemPriorizacao(6L, Prioridade.BAIXA, 0)
        );

        List<Long> ordenados = service.ordenarDeterminados(clientes).stream()
                .map(PriorizacaoService.ItemPriorizacao::clienteId)
                .toList();

        assertEquals(List.of(4L, 2L, 3L, 1L, 6L), ordenados);
    }

    @Test
    void deveSepararPrioridadesIndeterminadas() {
        List<PriorizacaoService.ItemPriorizacao> clientes = List.of(
                new PriorizacaoService.ItemPriorizacao(5L, Prioridade.INDETERMINADA, 0),
                new PriorizacaoService.ItemPriorizacao(3L, Prioridade.ALTA, 3),
                new PriorizacaoService.ItemPriorizacao(2L, Prioridade.INDETERMINADA, 1)
        );

        List<Long> indeterminados = service.listarIndeterminados(clientes).stream()
                .map(PriorizacaoService.ItemPriorizacao::clienteId)
                .toList();

        assertEquals(List.of(2L, 5L), indeterminados);
    }

    @Test
    void deveRejeitarItemPriorizacaoInvalido() {
        assertThrows(IllegalArgumentException.class,
                () -> new PriorizacaoService.ItemPriorizacao(0L, Prioridade.ALTA, 2));

        assertThrows(IllegalArgumentException.class,
                () -> new PriorizacaoService.ItemPriorizacao(1L, null, 2));

        assertThrows(IllegalArgumentException.class,
                () -> new PriorizacaoService.ItemPriorizacao(1L, Prioridade.ALTA, -1));
    }
}