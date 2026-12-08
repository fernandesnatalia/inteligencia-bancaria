package br.com.inteligencia.dto;

import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.StatusResultado;
import java.time.LocalDateTime;
import java.util.HashMap;

public record IndicadorFinanceiroResponse(
        Long id,
        OrigemDados origemDados,
        StatusResultado status,
        LocalDateTime dataProcessamento,
        IndicadoresResponse indicadores
) {

    public static IndicadorFinanceiroResponse from(IndicadorFinanceiro indicador) {
        return new IndicadorFinanceiroResponse(
                indicador.getId(),
                indicador.getOrigemDados(),
                indicador.getStatus(),
                indicador.getDataProcessamento(),
                new IndicadoresResponse(
                        indicador.getCliente().getId(),
                        indicador.getDataReferencia(),
                        indicador.getPeriodoDias(),
                        indicador.getEntradas(),
                        indicador.getSaidas(),
                        indicador.getResultadoFinanceiro(),
                        indicador.getSaldoConsolidado(),
                        indicador.getSaldoMedio(),
                        indicador.getComprometimentoEntradas(),
                        indicador.getVariacaoEntradas(),
                        indicador.getVariacaoSaidas(),
                        indicador.getCapacidadePoupanca(),
                        indicador.getTicketMedio(),
                        indicador.getFrequenciaTransacional(),
                        new HashMap<>(indicador.getDistribuicaoDespesas()),
                        new HashMap<>(indicador.getDistribuicaoRecursosInstituicao()),
                        indicador.getFrequenciaRecebimentosRecorrentes(),
                        indicador.getCoeficienteVariacaoRecebimentos(),
                        indicador.getTotalPagamentosParcelas(),
                        indicador.getComprometimentoParcelas()
                )
        );
    }
}