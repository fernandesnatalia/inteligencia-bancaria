package br.com.inteligencia.service;

import br.com.inteligencia.config.ParametrosKriterion;
import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.StatusCriterio;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

@Service
public class RiscoFinanceiroService {

    public StatusCriterio avaliarDeficitRecorrente(
            BigDecimal resultadoAtual,
            BigDecimal resultadoAnterior
    ) {
        if ((resultadoAtual != null && resultadoAtual.signum() >= 0)
                || (resultadoAnterior != null && resultadoAnterior.signum() >= 0)) {
            return StatusCriterio.NAO_CONFIRMADO;
        }

        if (resultadoAtual == null || resultadoAnterior == null) {
            return StatusCriterio.INDETERMINADO;
        }

        return StatusCriterio.CONFIRMADO;
    }

    public StatusCriterio avaliarReducaoEntradas(BigDecimal variacao) {
        if (variacao == null) {
            return StatusCriterio.INDETERMINADO;
        }

        return status(variacao.compareTo(ParametrosKriterion.REDUCAO_ENTRADAS) <= 0);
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
        StatusCriterio entradas = maiorOuIgual(
                comprometimentoEntradas,
                ParametrosKriterion.COMPROMETIMENTO_ENTRADAS
        );

        StatusCriterio parcelas = maiorOuIgual(
                comprometimentoParcelas,
                ParametrosKriterion.COMPROMETIMENTO_PARCELAS
        );

        if (entradas == StatusCriterio.CONFIRMADO
                || parcelas == StatusCriterio.CONFIRMADO) {
            return StatusCriterio.CONFIRMADO;
        }

        if (entradas == StatusCriterio.INDETERMINADO
                || parcelas == StatusCriterio.INDETERMINADO) {
            return StatusCriterio.INDETERMINADO;
        }

        return StatusCriterio.NAO_CONFIRMADO;
    }

    public StatusCriterio avaliarInstabilidade(BigDecimal coeficiente) {
        return maiorOuIgual(coeficiente, ParametrosKriterion.INSTABILIDADE_FINANCEIRA);
    }

    public StatusCriterio avaliarTendenciaPreditiva(BigDecimal previsao) {
        if (previsao == null) {
            return StatusCriterio.INDETERMINADO;
        }

        return status(previsao.signum() < 0);
    }

    public CategoriaRisco classificarRisco(
            StatusCriterio deficitRecorrente,
            StatusCriterio reducaoEntradas,
            StatusCriterio crescimentoDespesas,
            StatusCriterio reducaoSaldo,
            StatusCriterio comprometimento,
            StatusCriterio instabilidade,
            StatusCriterio tendenciaPreditiva
    ) {
        List<StatusCriterio> criterios = Arrays.asList(
                deficitRecorrente,
                reducaoEntradas,
                crescimentoDespesas,
                reducaoSaldo,
                comprometimento,
                instabilidade,
                tendenciaPreditiva
        );

        if (criterios.stream().anyMatch(criterio -> criterio == null)) {
            throw new IllegalArgumentException("Critério de risco inválido.");
        }

        int confirmados = (int) criterios.stream()
                .filter(criterio -> criterio == StatusCriterio.CONFIRMADO)
                .count();

        int indeterminados = (int) criterios.stream()
                .filter(criterio -> criterio == StatusCriterio.INDETERMINADO)
                .count();

        CategoriaRisco minimo = categoriaPorQuantidade(confirmados);
        CategoriaRisco maximo = categoriaPorQuantidade(confirmados + indeterminados);

        return minimo == maximo
                ? minimo
                : CategoriaRisco.INDETERMINADO;
    }

    private CategoriaRisco categoriaPorQuantidade(int quantidade) {
        if (quantidade >= ParametrosKriterion.CRITERIOS_RISCO_ALTO) {
            return CategoriaRisco.ALTO;
        }

        return quantidade > 0
                ? CategoriaRisco.MODERADO
                : CategoriaRisco.BAIXO;
    }

    private StatusCriterio maiorOuIgual(BigDecimal valor, BigDecimal limite) {
        if (valor == null) {
            return StatusCriterio.INDETERMINADO;
        }

        return status(valor.compareTo(limite) >= 0);
    }

    private StatusCriterio status(boolean condicao) {
        return condicao
                ? StatusCriterio.CONFIRMADO
                : StatusCriterio.NAO_CONFIRMADO;
    }
}