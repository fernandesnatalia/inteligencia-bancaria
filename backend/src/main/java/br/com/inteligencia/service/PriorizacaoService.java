package br.com.inteligencia.service;

import br.com.inteligencia.config.ParametrosKriterion;
import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.Prioridade;
import br.com.inteligencia.model.StatusCriterio;
import br.com.inteligencia.model.TipoOportunidade;
import org.springframework.stereotype.Service;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

@Service
public class PriorizacaoService {

    private static final List<TipoOportunidade> OPORTUNIDADES_COMERCIAIS = List.of(
            TipoOportunidade.CENTRALIZACAO_BANCARIA,
            TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA,
            TipoOportunidade.FORMACAO_RESERVAS
    );

    public Prioridade classificarPrioridadePreventiva(CategoriaRisco risco) {
        if (risco == null) {
            return Prioridade.INDETERMINADA;
        }

        return switch (risco) {
            case ALTO -> Prioridade.ALTA;
            case MODERADO -> Prioridade.MEDIA;
            case BAIXO -> Prioridade.BAIXA;
            case INDETERMINADO -> Prioridade.INDETERMINADA;
        };
    }

    public Prioridade classificarPrioridadeComercial(
            Map<TipoOportunidade, StatusCriterio> oportunidades
    ) {
        if (oportunidades == null) {
            return Prioridade.INDETERMINADA;
        }

        int confirmados = 0;
        int indeterminados = 0;

        for (TipoOportunidade tipo : OPORTUNIDADES_COMERCIAIS) {
            StatusCriterio criterio = oportunidades.get(tipo);

            if (criterio == StatusCriterio.CONFIRMADO) {
                confirmados++;
            } else if (criterio == null || criterio == StatusCriterio.INDETERMINADO) {
                indeterminados++;
            }
        }

        Prioridade minima = prioridadePorQuantidade(confirmados);
        Prioridade maxima = prioridadePorQuantidade(confirmados + indeterminados);

        return minima == maxima
                ? minima
                : Prioridade.INDETERMINADA;
    }

    public record ItemPriorizacao(
            Long clienteId,
            Prioridade prioridade,
            int evidenciasConfirmadas
    ) {
        public ItemPriorizacao {
            if (clienteId == null
                    || clienteId <= 0
                    || prioridade == null
                    || evidenciasConfirmadas < 0) {
                throw new IllegalArgumentException("Item de priorização inválido.");
            }
        }
    }

    public List<ItemPriorizacao> ordenarDeterminados(List<ItemPriorizacao> clientes) {
        return clientes.stream()
                .filter(cliente -> cliente.prioridade() != Prioridade.INDETERMINADA)
                .sorted(Comparator
                        .comparingInt((ItemPriorizacao cliente) -> pesoPrioridade(cliente.prioridade()))
                        .reversed()
                        .thenComparing(
                                Comparator.comparingInt(ItemPriorizacao::evidenciasConfirmadas).reversed()
                        )
                        .thenComparing(ItemPriorizacao::clienteId))
                .toList();
    }

    public List<ItemPriorizacao> listarIndeterminados(List<ItemPriorizacao> clientes) {
        return clientes.stream()
                .filter(cliente -> cliente.prioridade() == Prioridade.INDETERMINADA)
                .sorted(Comparator.comparing(ItemPriorizacao::clienteId))
                .toList();
    }

    private Prioridade prioridadePorQuantidade(int quantidade) {
        if (quantidade >= ParametrosKriterion.OPORTUNIDADES_PRIORIDADE_ALTA) {
            return Prioridade.ALTA;
        }

        return quantidade > 0
                ? Prioridade.MEDIA
                : Prioridade.BAIXA;
    }

    private int pesoPrioridade(Prioridade prioridade) {
        return switch (prioridade) {
            case ALTA -> 3;
            case MEDIA -> 2;
            case BAIXA -> 1;
            case INDETERMINADA -> 0;
        };
    }
}