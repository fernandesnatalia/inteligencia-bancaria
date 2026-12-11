package br.com.inteligencia.service;

import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.Oportunidade;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.SegmentacaoCliente;
import br.com.inteligencia.model.StatusCriterio;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.model.TipoOportunidade;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import br.com.inteligencia.repository.OportunidadeRepository;
import br.com.inteligencia.repository.SegmentacaoClienteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class AnaliseSegmentosService {

    private final SegmentacaoClienteRepository segmentacaoRepository;
    private final IndicadorFinanceiroRepository indicadorRepository;
    private final OportunidadeRepository oportunidadeRepository;

    public AnaliseSegmentosService(
            SegmentacaoClienteRepository segmentacaoRepository,
            IndicadorFinanceiroRepository indicadorRepository,
            OportunidadeRepository oportunidadeRepository
    ) {
        this.segmentacaoRepository = segmentacaoRepository;
        this.indicadorRepository = indicadorRepository;
        this.oportunidadeRepository = oportunidadeRepository;
    }

    public record Metrica(
            Double media,
            long observacoes
    ) {}

    public record Criterio(
            long confirmados,
            long naoConfirmados,
            long indeterminados,
            long indisponiveis
    ) {}

    public record PerfilSegmento(
            String segmento,
            int clientes,
            Map<String, Metrica> indicadores,
            Map<String, Criterio> oportunidades
    ) {}

    public record Resultado(
            LocalDate dataReferencia,
            int periodoSegmentacao,
            int periodoOportunidades,
            List<PerfilSegmento> segmentos
    ) {}

    public Resultado consultar(LocalDate dataReferencia) {

        List<SegmentacaoCliente> segmentacoes =
                segmentacaoRepository
                        .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                                dataReferencia, 90, OrigemDados.PAGBANK);

        Map<Long, IndicadorFinanceiro> indicadores =
                indicadorRepository
                        .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                                dataReferencia, 90, OrigemDados.PAGBANK)
                        .stream()
                        .filter(item -> item.getStatus() == StatusResultado.PROCESSADO)
                        .collect(Collectors.toMap(
                                item -> item.getCliente().getId(),
                                Function.identity()
                        ));

        Map<Long, List<Oportunidade>> oportunidades =
                oportunidadeRepository
                        .findAllByDataReferenciaAndPeriodoDias(dataReferencia, 30)
                        .stream()
                        .filter(this::oportunidadeComercialValida)
                        .collect(Collectors.groupingBy(
                                item -> item.getCliente().getId()
                        ));

        Map<String, List<SegmentacaoCliente>> grupos =
                segmentacoes.stream()
                        .filter(item -> item.getStatus() == StatusResultado.PROCESSADO)
                        .filter(item -> item.getSegmento() != null)
                        .filter(item -> !item.getSegmento().isBlank())
                        .collect(Collectors.groupingBy(
                                SegmentacaoCliente::getSegmento
                        ));

        List<PerfilSegmento> perfis = new ArrayList<>();

        grupos.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .forEach(entry -> {

                    List<Long> clientes = entry.getValue().stream()
                            .map(item -> item.getCliente().getId())
                            .distinct()
                            .toList();

                    List<IndicadorFinanceiro> registros = clientes.stream()
                            .map(indicadores::get)
                            .filter(Objects::nonNull)
                            .toList();

                    Map<String, Metrica> metricas = new LinkedHashMap<>();

                    metricas.put("entradas", media(registros, IndicadorFinanceiro::getEntradas));
                    metricas.put("saidas", media(registros, IndicadorFinanceiro::getSaidas));
                    metricas.put("resultadoFinanceiro", media(registros, IndicadorFinanceiro::getResultadoFinanceiro));
                    metricas.put("saldo", media(registros, IndicadorFinanceiro::getSaldoConsolidado));
                    metricas.put("ticketMedio", media(registros, IndicadorFinanceiro::getTicketMedio));
                    metricas.put("comprometimento", media(registros, IndicadorFinanceiro::getComprometimentoEntradas));
                    metricas.put("poupanca", media(registros, IndicadorFinanceiro::getCapacidadePoupanca));
                    metricas.put("recorrencia", media(registros, IndicadorFinanceiro::getFrequenciaRecebimentosRecorrentes));
                    metricas.put("instabilidade", media(registros, IndicadorFinanceiro::getCoeficienteVariacaoRecebimentos));
                    metricas.put("movimentacao", media(registros, IndicadorFinanceiro::getFrequenciaTransacional));

                    Map<String, Criterio> criterios = new LinkedHashMap<>();

                    for (TipoOportunidade tipo : List.of(
                            TipoOportunidade.CENTRALIZACAO_BANCARIA,
                            TipoOportunidade.FORMACAO_RESERVAS,
                            TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA
                    )) {

                        criterios.put(tipo.name(), agregarCriterio(clientes, oportunidades, tipo));
                    }

                    perfis.add(new PerfilSegmento(entry.getKey(), clientes.size(), metricas, criterios
                    ));
                });

        return new Resultado(dataReferencia, 90, 30, perfis);
    }

    private Metrica media(
            List<IndicadorFinanceiro> registros,
            Function<IndicadorFinanceiro, ? extends Number> extrator
    ) {
        List<Double> valores = registros.stream()
                .map(extrator)
                .filter(Objects::nonNull)
                .map(Number::doubleValue)
                .toList();

        Double media = valores.isEmpty()
                ? null
                : valores.stream()
                .mapToDouble(Double::doubleValue)
                .average()
                .orElseThrow();

        return new Metrica(media, valores.size());
    }

    private boolean oportunidadeComercialValida(Oportunidade item) {

        if (TipoOportunidade.CENTRALIZACAO_BANCARIA.name().equals(item.getCategoria())) {
            return item.getOrigemDados() == OrigemDados.CONSOLIDADA && item.getCliente().isOpenFinance();
        }

        return item.getOrigemDados() == OrigemDados.PAGBANK
                && (TipoOportunidade.FORMACAO_RESERVAS.name().equals(item.getCategoria())
                || TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA.name().equals(item.getCategoria())
        );
    }

    private Criterio agregarCriterio(
            List<Long> clientes,
            Map<Long, List<Oportunidade>> oportunidades,
            TipoOportunidade tipo
    ) {
        long confirmados = 0;
        long naoConfirmados = 0;
        long indeterminados = 0;
        long indisponiveis = 0;

        for (Long clienteId : clientes) {

            Oportunidade oportunidade = oportunidades
                    .getOrDefault(clienteId, List.of())
                    .stream()
                    .filter(item -> tipo.name().equals(item.getCategoria()))
                    .findFirst()
                    .orElse(null);

            if (oportunidade == null || oportunidade.getStatusCriterio() == null) {
                indisponiveis++;
                continue;
            }

            StatusCriterio status = oportunidade.getStatusCriterio();

            if (status == StatusCriterio.INDETERMINADO) {
                indeterminados++;
            } else if (oportunidade.getStatus() != StatusResultado.PROCESSADO) {
                indisponiveis++;
            } else if (status == StatusCriterio.CONFIRMADO) {
                confirmados++;
            } else if (status == StatusCriterio.NAO_CONFIRMADO) {
                naoConfirmados++;
            }
        }

        return new Criterio(confirmados, naoConfirmados, indeterminados, indisponiveis);
    }
}