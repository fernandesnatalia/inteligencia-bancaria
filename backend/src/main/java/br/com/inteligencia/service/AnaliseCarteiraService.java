package br.com.inteligencia.service;

import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import br.com.inteligencia.repository.PrevisaoFinanceiraRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class AnaliseCarteiraService {

    private final IndicadorFinanceiroRepository indicadorRepository;
    private final PrevisaoFinanceiraRepository previsaoRepository;

    public AnaliseCarteiraService(
            IndicadorFinanceiroRepository indicadorRepository,
            PrevisaoFinanceiraRepository previsaoRepository
    ) {
        this.indicadorRepository = indicadorRepository;
        this.previsaoRepository = previsaoRepository;
    }

    public record ExposicaoFinanceira(
            Long clienteId,
            BigDecimal comprometimento,
            BigDecimal resultadoFinanceiro
    ) {}

    public record PrevisaoIndividual(
            Long clienteId,
            BigDecimal resultadoPrevisto
    ) {}

    public record Resultado(
            LocalDate dataReferencia,
            int periodoDias,
            int horizonteDias,
            OrigemDados origemDados,
            int registrosIndicadores,
            int registrosPrevisoes,
            List<ExposicaoFinanceira> exposicoes,
            List<PrevisaoIndividual> previsoes
    ) {}

    public Resultado consultar(LocalDate dataReferencia) {

        var indicadores = indicadorRepository
                .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                        dataReferencia, 30, OrigemDados.PAGBANK);

        var previsoes = previsaoRepository
                .findAllByDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
                        dataReferencia, 30, OrigemDados.PAGBANK, 30);

        List<ExposicaoFinanceira> exposicoes = indicadores.stream()
                .filter(item -> item.getStatus() == StatusResultado.PROCESSADO)
                .map(this::converterExposicao)
                .toList();

        List<PrevisaoIndividual> resultados = previsoes.stream()
                .filter(item -> item.getStatus() == StatusResultado.PROCESSADO)
                .filter(item -> item.getResultadoFinanceiroPrevisto() != null)
                .map(item -> new PrevisaoIndividual(
                        item.getCliente().getId(),
                        item.getResultadoFinanceiroPrevisto()
                ))
                .toList();

        return new Resultado(
                dataReferencia,
                30,
                30,
                OrigemDados.PAGBANK,
                indicadores.size(),
                previsoes.size(),
                exposicoes,
                resultados
        );
    }

    private ExposicaoFinanceira converterExposicao(
            IndicadorFinanceiro indicador
    ) {
        return new ExposicaoFinanceira(
                indicador.getCliente().getId(),
                indicador.getComprometimentoEntradas(),
                indicador.getResultadoFinanceiro()
        );
    }
}