package br.com.inteligencia.service;

import br.com.inteligencia.config.ParametrosKriterion;
import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.StatusCriterio;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.Map;

@Service
public class OportunidadeService {

    private final RiscoFinanceiroService riscoFinanceiroService;

    public OportunidadeService(RiscoFinanceiroService riscoFinanceiroService) {
        this.riscoFinanceiroService = riscoFinanceiroService;
    }

    public StatusCriterio avaliarOrganizacaoFinanceira(
            BigDecimal resultadoAtual,
            BigDecimal resultadoAnterior,
            BigDecimal comprometimentoEntradas
    ) {
        StatusCriterio deficit = riscoFinanceiroService.avaliarDeficitRecorrente(
                resultadoAtual, resultadoAnterior
        );

        if (deficit == StatusCriterio.CONFIRMADO
                || (comprometimentoEntradas != null
                && comprometimentoEntradas.compareTo(ParametrosKriterion.COMPROMETIMENTO_ENTRADAS) >= 0)) {
            return StatusCriterio.CONFIRMADO;
        }

        if (deficit == StatusCriterio.INDETERMINADO || comprometimentoEntradas == null) {
            return StatusCriterio.INDETERMINADO;
        }

        return StatusCriterio.NAO_CONFIRMADO;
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
                || distribuicao.size() < 2) {
            return StatusCriterio.INDETERMINADO;
        }

        BigDecimal participacaoPagBank = null;
        BigDecimal total = BigDecimal.ZERO;
        BigDecimal cem = new BigDecimal("100");

        for (Map.Entry<String, BigDecimal> item : distribuicao.entrySet()) {
            String instituicao = item.getKey();
            BigDecimal percentual = item.getValue();

            if (instituicao == null
                    || instituicao.isBlank()
                    || percentual == null
                    || percentual.signum() < 0
                    || percentual.compareTo(cem) > 0) {
                return StatusCriterio.INDETERMINADO;
            }

            if ("PagBank".equalsIgnoreCase(instituicao)) {
                if (participacaoPagBank != null) {
                    return StatusCriterio.INDETERMINADO;
                }

                participacaoPagBank = percentual;
            }

            total = total.add(percentual);
        }

        if (participacaoPagBank == null
                || total.subtract(cem).abs().compareTo(ParametrosKriterion.TOLERANCIA_DISTRIBUICAO) > 0) {
            return StatusCriterio.INDETERMINADO;
        }

        return status(participacaoPagBank.compareTo(ParametrosKriterion.CENTRALIZACAO_BANCARIA) < 0);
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

        if (variacaoEntradas == null
                || resultadoFinanceiro == null
                || capacidadePoupanca == null) {
            return StatusCriterio.INDETERMINADO;
        }

        return status(
                variacaoEntradas.compareTo(ParametrosKriterion.CRESCIMENTO_ENTRADAS) >= 0
                        && resultadoFinanceiro.signum() > 0
                        && capacidadePoupanca.signum() > 0
        );
    }

    public StatusCriterio avaliarFormacaoReservas(
            BigDecimal resultadoAtual,
            BigDecimal resultadoAnterior,
            BigDecimal capacidadePoupanca,
            BigDecimal saldoConsolidado
    ) {
        if (resultadoAtual == null
                || resultadoAnterior == null
                || capacidadePoupanca == null
                || saldoConsolidado == null) {
            return StatusCriterio.INDETERMINADO;
        }

        return status(
                resultadoAtual.signum() > 0
                        && resultadoAnterior.signum() > 0
                        && capacidadePoupanca.compareTo(ParametrosKriterion.CAPACIDADE_POUPANCA) >= 0
                        && saldoConsolidado.signum() > 0
        );
    }

    public StatusCriterio avaliarAcompanhamentoPreventivo(
            CategoriaRisco risco,
            BigDecimal previsao
    ) {
        if (risco == null) {
            return StatusCriterio.INDETERMINADO;
        }

        return switch (risco) {
            case ALTO -> StatusCriterio.CONFIRMADO;
            case MODERADO -> riscoFinanceiroService.avaliarTendenciaPreditiva(previsao);
            case BAIXO -> StatusCriterio.NAO_CONFIRMADO;
            case INDETERMINADO -> StatusCriterio.INDETERMINADO;
        };
    }

    private StatusCriterio status(boolean condicao) {
        return condicao
                ? StatusCriterio.CONFIRMADO
                : StatusCriterio.NAO_CONFIRMADO;
    }
}