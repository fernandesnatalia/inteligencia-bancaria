package br.com.inteligencia.service;

import br.com.inteligencia.config.ParametrosKriterion;
import br.com.inteligencia.kriterion.*;
import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.Prioridade;
import br.com.inteligencia.model.StatusCriterio;
import br.com.inteligencia.model.TipoOportunidade;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.Comparator;
import java.util.Map;

@Service
public class RiscoFinanceiroService {

    public RiscoTransacional avaliarRiscoTransacional(BigDecimal score) {
        if (score == null) {
            return RiscoTransacional.NAO_AVALIADA;
        }

        if (score.signum() < 0 || score.compareTo(BigDecimal.ONE) > 0) {
            throw new IllegalArgumentException("Score de fraude inválido.");
        }

        return score.compareTo(ParametrosKriterion.LIMIAR_FRAUDE) >= 0
                ? RiscoTransacional.SUSPEITA
                : RiscoTransacional.NORMAL;
    }

    public StatusCriterio avaliarDeficitRecorrente(
            BigDecimal resultadoAtual,
            BigDecimal resultadoAnterior
    ) {
        return e(
                negativo(resultadoAtual),
                negativo(resultadoAnterior)
        );
    }

    public StatusCriterio avaliarReducaoEntradas(BigDecimal variacao) {
        return menorOuIgual(variacao, ParametrosKriterion.REDUCAO_ENTRADAS);
    }

    public StatusCriterio avaliarCrescimentoDespesas(BigDecimal variacao) {
        return maiorOuIgual(variacao, ParametrosKriterion.CRESCIMENTO_DESPESAS);
    }

    public StatusCriterio avaliarReducaoSaldo(
            BigDecimal saldoAtual,
            BigDecimal saldoAnterior
    ) {
        if (saldoAtual == null || saldoAnterior == null) {
            return StatusCriterio.INDETERMINADO;
        }

        return status(saldoAtual.compareTo(saldoAnterior) < 0);
    }

    public StatusCriterio avaliarComprometimento(
            BigDecimal comprometimentoEntradas,
            BigDecimal comprometimentoParcelas
    ) {
        return ou(
                maiorOuIgual(
                        comprometimentoEntradas,
                        ParametrosKriterion.COMPROMETIMENTO_ENTRADAS
                ),
                maiorOuIgual(
                        comprometimentoParcelas,
                        ParametrosKriterion.COMPROMETIMENTO_PARCELAS
                )
        );
    }

    public StatusCriterio avaliarInstabilidade(BigDecimal coeficiente) {
        return maiorOuIgual(
                coeficiente,
                ParametrosKriterion.INSTABILIDADE_FINANCEIRA
        );
    }

    public StatusCriterio avaliarTendenciaPreditiva(BigDecimal previsao) {
        return negativo(previsao);
    }

    public CategoriaRisco classificarRisco(
            Collection<StatusCriterio> criterios
    ) {
        validarCriterios(criterios, 7);

        int confirmados = contarConfirmados(criterios);
        int indeterminados = contarIndeterminados(criterios);

        CategoriaRisco minimo = categoriaPorQuantidade(confirmados);
        CategoriaRisco maximo = categoriaPorQuantidade(confirmados + indeterminados);

        return minimo == maximo
                ? minimo
                : CategoriaRisco.INDETERMINADO;
    }

    public StatusCriterio avaliarOrganizacaoFinanceira(
            BigDecimal resultadoAtual,
            BigDecimal resultadoAnterior,
            BigDecimal comprometimentoEntradas
    ) {
        return ou(
                avaliarDeficitRecorrente(resultadoAtual, resultadoAnterior),
                maiorOuIgual(
                        comprometimentoEntradas,
                        ParametrosKriterion.COMPROMETIMENTO_ENTRADAS
                )
        );
    }

    public StatusCriterio avaliarCentralizacaoBancaria(
            boolean consentimentoVigente,
            boolean dadosConsolidados,
            BigDecimal saldoConsolidado,
            Map<String, BigDecimal> distribuicao
    ) {
        if (!consentimentoVigente
                || !dadosConsolidados
                || saldoConsolidado == null
                || saldoConsolidado.signum() <= 0
                || distribuicao == null
                || distribuicao.size() < 2
                || !distribuicao.containsKey("PagBank")) {
            return StatusCriterio.INDETERMINADO;
        }

        BigDecimal total = BigDecimal.ZERO;
        BigDecimal cem = new BigDecimal("100");

        for (BigDecimal percentual : distribuicao.values()) {
            if (percentual == null
                    || percentual.signum() < 0
                    || percentual.compareTo(cem) > 0) {
                return StatusCriterio.INDETERMINADO;
            }

            total = total.add(percentual);
        }

        if (total.subtract(cem).abs().compareTo(
                ParametrosKriterion.TOLERANCIA_DISTRIBUICAO
        ) > 0) {
            return StatusCriterio.INDETERMINADO;
        }

        return status(distribuicao.get("PagBank").compareTo(
                ParametrosKriterion.CENTRALIZACAO_BANCARIA
        ) < 0);
    }

    public StatusCriterio avaliarCrescimentoCapacidadeFinanceira(
            BigDecimal variacaoEntradas,
            BigDecimal entradasAnteriores,
            BigDecimal resultadoFinanceiro,
            BigDecimal capacidadePoupanca
    ) {
        if (entradasAnteriores == null || entradasAnteriores.signum() <= 0) {
            return StatusCriterio.INDETERMINADO;
        }

        return e(
                maiorOuIgual(
                        variacaoEntradas,
                        ParametrosKriterion.CRESCIMENTO_ENTRADAS
                ),
                positivo(resultadoFinanceiro),
                positivo(capacidadePoupanca)
        );
    }

    public StatusCriterio avaliarFormacaoReservas(
            BigDecimal resultadoAtual,
            BigDecimal resultadoAnterior,
            BigDecimal capacidadePoupanca,
            BigDecimal saldoConsolidado
    ) {
        return e(
                positivo(resultadoAtual),
                positivo(resultadoAnterior),
                maiorOuIgual(
                        capacidadePoupanca,
                        ParametrosKriterion.CAPACIDADE_POUPANCA
                ),
                positivo(saldoConsolidado)
        );
    }

    public StatusCriterio avaliarAcompanhamentoPreventivo(
            CategoriaRisco risco,
            BigDecimal previsao
    ) {
        if (risco == null || risco == CategoriaRisco.INDETERMINADO) {
            return StatusCriterio.INDETERMINADO;
        }

        return switch (risco) {
            case ALTO -> StatusCriterio.CONFIRMADO;
            case MODERADO -> negativo(previsao);
            case BAIXO -> StatusCriterio.NAO_CONFIRMADO;
            case INDETERMINADO -> StatusCriterio.INDETERMINADO;
        };
    }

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

        StatusCriterio[] comerciais = {
                oportunidades.get(TipoOportunidade.CENTRALIZACAO_BANCARIA),
                oportunidades.get(TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA),
                oportunidades.get(TipoOportunidade.FORMACAO_RESERVAS)
        };

        int confirmados = 0;
        int indeterminados = 0;

        for (StatusCriterio criterio : comerciais) {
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
            if (clienteId == null || clienteId <= 0
                    || prioridade == null
                    || evidenciasConfirmadas < 0) {
                throw new IllegalArgumentException("Item de priorização inválido.");
            }
        }
    }

    public Comparator<ItemPriorizacao> comparadorPrioridade() {
        return Comparator
                .comparingInt((ItemPriorizacao item) -> pesoPrioridade(item.prioridade()))
                .reversed()
                .thenComparing(
                        Comparator.comparingInt(ItemPriorizacao::evidenciasConfirmadas).reversed()
                )
                .thenComparing(ItemPriorizacao::clienteId);
    }

    private int pesoPrioridade(Prioridade prioridade) {
        return switch (prioridade) {
            case ALTA -> 3;
            case MEDIA -> 2;
            case BAIXA -> 1;
            case INDETERMINADA -> 0;
        };
    }

    private CategoriaRisco categoriaPorQuantidade(int quantidade) {
        if (quantidade >= ParametrosKriterion.CRITERIOS_RISCO_ALTO) {
            return CategoriaRisco.ALTO;
        }

        return quantidade > 0
                ? CategoriaRisco.MODERADO
                : CategoriaRisco.BAIXO;
    }

    private Prioridade prioridadePorQuantidade(int quantidade) {
        if (quantidade >= ParametrosKriterion.OPORTUNIDADES_PRIORIDADE_ALTA) {
            return Prioridade.ALTA;
        }

        return quantidade > 0
                ? Prioridade.MEDIA
                : Prioridade.BAIXA;
    }

    private int contarConfirmados(Collection<StatusCriterio> criterios) {
        return (int) criterios.stream()
                .filter(criterio -> criterio == StatusCriterio.CONFIRMADO)
                .count();
    }

    private int contarIndeterminados(Collection<StatusCriterio> criterios) {
        return (int) criterios.stream()
                .filter(criterio -> criterio == StatusCriterio.INDETERMINADO)
                .count();
    }

    private void validarCriterios(
            Collection<StatusCriterio> criterios,
            int quantidadeEsperada
    ) {
        if (criterios == null
                || criterios.size() != quantidadeEsperada
                || criterios.stream().anyMatch(criterio -> criterio == null)) {
            throw new IllegalArgumentException("Conjunto de critérios inválido.");
        }
    }

    private StatusCriterio positivo(BigDecimal valor) {
        return valor == null
                ? StatusCriterio.INDETERMINADO
                : status(valor.signum() > 0);
    }

    private StatusCriterio negativo(BigDecimal valor) {
        return valor == null
                ? StatusCriterio.INDETERMINADO
                : status(valor.signum() < 0);
    }

    private StatusCriterio maiorOuIgual(BigDecimal valor, BigDecimal limite) {
        return valor == null
                ? StatusCriterio.INDETERMINADO
                : status(valor.compareTo(limite) >= 0);
    }

    private StatusCriterio menorOuIgual(BigDecimal valor, BigDecimal limite) {
        return valor == null
                ? StatusCriterio.INDETERMINADO
                : status(valor.compareTo(limite) <= 0);
    }

    private StatusCriterio status(boolean condicao) {
        return condicao
                ? StatusCriterio.CONFIRMADO
                : StatusCriterio.NAO_CONFIRMADO;
    }

    private StatusCriterio e(StatusCriterio... criterios) {
        boolean indeterminado = false;

        for (StatusCriterio criterio : criterios) {
            if (criterio == StatusCriterio.NAO_CONFIRMADO) {
                return StatusCriterio.NAO_CONFIRMADO;
            }

            if (criterio == StatusCriterio.INDETERMINADO) {
                indeterminado = true;
            }
        }

        return indeterminado
                ? StatusCriterio.INDETERMINADO
                : StatusCriterio.CONFIRMADO;
    }

    private StatusCriterio ou(StatusCriterio... criterios) {
        boolean indeterminado = false;

        for (StatusCriterio criterio : criterios) {
            if (criterio == StatusCriterio.CONFIRMADO) {
                return StatusCriterio.CONFIRMADO;
            }

            if (criterio == StatusCriterio.INDETERMINADO) {
                indeterminado = true;
            }
        }

        return indeterminado
                ? StatusCriterio.INDETERMINADO
                : StatusCriterio.NAO_CONFIRMADO;
    }
}