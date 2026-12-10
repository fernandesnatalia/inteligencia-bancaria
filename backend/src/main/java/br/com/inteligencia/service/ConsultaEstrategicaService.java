package br.com.inteligencia.service;

import br.com.inteligencia.config.ParametrosKriterion;
import br.com.inteligencia.dto.ClienteEstrategicoResponse;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.AvaliacaoFinanceira;
import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.Oportunidade;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.SegmentacaoCliente;
import br.com.inteligencia.model.StatusCriterio;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.model.TipoOportunidade;
import br.com.inteligencia.repository.AvaliacaoFinanceiraRepository;
import br.com.inteligencia.repository.OportunidadeRepository;
import br.com.inteligencia.repository.SegmentacaoClienteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class ConsultaEstrategicaService {

    private final AvaliacaoFinanceiraRepository avaliacaoFinanceiraRepository;
    private final SegmentacaoClienteRepository segmentacaoClienteRepository;
    private final OportunidadeRepository oportunidadeRepository;

    public ConsultaEstrategicaService(
            AvaliacaoFinanceiraRepository avaliacaoFinanceiraRepository,
            SegmentacaoClienteRepository segmentacaoClienteRepository,
            OportunidadeRepository oportunidadeRepository
    ) {
        this.avaliacaoFinanceiraRepository = avaliacaoFinanceiraRepository;
        this.segmentacaoClienteRepository = segmentacaoClienteRepository;
        this.oportunidadeRepository = oportunidadeRepository;
    }

    public List<ClienteEstrategicoResponse> consultar(
            LocalDate dataReferencia,
            CategoriaRisco risco,
            String segmento,
            TipoOportunidade oportunidade
    ) {
        if (dataReferencia == null) {
            throw new RequisicaoInvalidaException("A data de referência é obrigatória.");
        }

        List<AvaliacaoFinanceira> avaliacoes = avaliacaoFinanceiraRepository
                .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                        dataReferencia,
                        ParametrosKriterion.PERIODO_FINANCEIRO,
                        OrigemDados.PAGBANK);

        List<SegmentacaoCliente> segmentacoes = segmentacaoClienteRepository
                .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                        dataReferencia,
                        ParametrosKriterion.PERIODO_INSTABILIDADE,
                        OrigemDados.PAGBANK);

        List<Oportunidade> oportunidades = oportunidadeRepository
                .findAllByDataReferenciaAndPeriodoDias(
                        dataReferencia,
                        ParametrosKriterion.PERIODO_FINANCEIRO);

        Map<Long, String> segmentosPorCliente = new HashMap<>();

        for (SegmentacaoCliente segmentacao : segmentacoes) {
            if (segmentacao.getStatus() == StatusResultado.PROCESSADO) {
                segmentosPorCliente.put(
                        segmentacao.getCliente().getId(),
                        segmentacao.getSegmento());
            }
        }

        Map<Long, List<TipoOportunidade>> oportunidadesPorCliente = new HashMap<>();

        for (Oportunidade registro : oportunidades) {
            if (registro.getStatusCriterio() != StatusCriterio.CONFIRMADO) {
                continue;
            }

            if (registro.getOrigemDados() == OrigemDados.CONSOLIDADA
                    && !registro.getCliente().isOpenFinance()) {
                continue;
            }

            oportunidadesPorCliente.computeIfAbsent(
                    registro.getCliente().getId(),
                    id -> new ArrayList<>()
            ).add(TipoOportunidade.valueOf(registro.getCategoria()));
        }

        return avaliacoes.stream()
                .map(avaliacao -> new ClienteEstrategicoResponse(
                        avaliacao.getCliente().getId(),
                        CategoriaRisco.valueOf(avaliacao.getClassificacao()),
                        segmentosPorCliente.get(avaliacao.getCliente().getId()),
                        oportunidadesPorCliente.getOrDefault(
                                avaliacao.getCliente().getId(), List.of())
                ))
                .filter(cliente -> risco == null || cliente.risco() == risco)
                .filter(cliente -> segmento == null
                        || segmento.equalsIgnoreCase(cliente.segmento()))
                .filter(cliente -> oportunidade == null
                        || cliente.oportunidades().contains(oportunidade))
                .sorted((a, b) -> a.clienteId().compareTo(b.clienteId()))
                .toList();
    }
}