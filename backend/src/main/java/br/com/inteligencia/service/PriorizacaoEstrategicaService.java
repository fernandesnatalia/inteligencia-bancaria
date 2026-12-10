package br.com.inteligencia.service;

import br.com.inteligencia.config.ParametrosKriterion;
import br.com.inteligencia.dto.PriorizacaoResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.AvaliacaoFinanceira;
import br.com.inteligencia.model.CategoriaRisco;
import br.com.inteligencia.model.Oportunidade;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.Prioridade;
import br.com.inteligencia.model.StatusCriterio;
import br.com.inteligencia.model.TipoOportunidade;
import br.com.inteligencia.repository.AvaliacaoFinanceiraRepository;
import br.com.inteligencia.repository.OportunidadeRepository;
import br.com.inteligencia.service.PriorizacaoService.ItemPriorizacao;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
@Transactional(readOnly = true)
public class PriorizacaoEstrategicaService {

    private static final int PERIODO = ParametrosKriterion.PERIODO_FINANCEIRO;

    private static final List<TipoOportunidade> TIPOS_COMERCIAIS = List.of(
            TipoOportunidade.CENTRALIZACAO_BANCARIA,
            TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA,
            TipoOportunidade.FORMACAO_RESERVAS
    );

    private final PriorizacaoService priorizacaoService;
    private final AvaliacaoFinanceiraRepository avaliacaoFinanceiraRepository;
    private final OportunidadeRepository oportunidadeRepository;

    public PriorizacaoEstrategicaService(
            PriorizacaoService priorizacaoService,
            AvaliacaoFinanceiraRepository avaliacaoFinanceiraRepository,
            OportunidadeRepository oportunidadeRepository
    ) {
        this.priorizacaoService = priorizacaoService;
        this.avaliacaoFinanceiraRepository = avaliacaoFinanceiraRepository;
        this.oportunidadeRepository = oportunidadeRepository;
    }

    public PriorizacaoResponse consultarPreventiva(LocalDate dataReferencia) {
        validarData(dataReferencia);

        List<AvaliacaoFinanceira> avaliacoes = avaliacaoFinanceiraRepository
                .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                        dataReferencia, PERIODO, OrigemDados.PAGBANK);

        if (avaliacoes.isEmpty()) {
            throw new NaoEncontradoException("Avaliações financeiras não encontradas.");
        }

        List<ItemPriorizacao> itens = new ArrayList<>();
        Map<Long, List<String>> justificativas = new TreeMap<>();

        for (AvaliacaoFinanceira avaliacao : avaliacoes) {
            Long clienteId = avaliacao.getCliente().getId();

            CategoriaRisco risco = CategoriaRisco.valueOf(
                    avaliacao.getClassificacao());

            Prioridade prioridade = priorizacaoService
                    .classificarPrioridadePreventiva(risco);

            int confirmados = (int) avaliacao.getEvidencias()
                    .stream()
                    .filter(evidencia -> evidencia.contains(": CONFIRMADO |"))
                    .count();

            itens.add(new ItemPriorizacao(
                    clienteId, prioridade, confirmados));

            List<String> evidencias = new ArrayList<>();
            evidencias.add("Risco financeiro: " + risco);
            evidencias.addAll(avaliacao.getEvidencias());

            justificativas.put(clienteId, evidencias);
        }

        return montarResposta(dataReferencia, itens, justificativas);
    }

    public PriorizacaoResponse consultarComercial(LocalDate dataReferencia) {
        validarData(dataReferencia);

        List<Oportunidade> oportunidades = oportunidadeRepository
                .findAllByDataReferenciaAndPeriodoDias(
                        dataReferencia, PERIODO);

        if (oportunidades.isEmpty()) {
            throw new NaoEncontradoException("Avaliações de oportunidades não encontradas.");
        }

        Map<Long, Map<TipoOportunidade, StatusCriterio>> criterios =
                new TreeMap<>();

        for (Oportunidade oportunidade : oportunidades) {
            Long clienteId = oportunidade.getCliente().getId();

            Map<TipoOportunidade, StatusCriterio> criteriosCliente =
                    criterios.computeIfAbsent(
                            clienteId,
                            id -> new EnumMap<>(TipoOportunidade.class));

            TipoOportunidade tipo = TipoOportunidade.valueOf(
                    oportunidade.getCategoria());

            if (!TIPOS_COMERCIAIS.contains(tipo)) {
                continue;
            }

            StatusCriterio status = oportunidade.getStatusCriterio();

            if (tipo == TipoOportunidade.CENTRALIZACAO_BANCARIA
                    && !oportunidade.getCliente().isOpenFinance()) {
                status = StatusCriterio.INDETERMINADO;
            }

            criteriosCliente.put(tipo, status);
        }

        List<ItemPriorizacao> itens = new ArrayList<>();
        Map<Long, List<String>> justificativas = new TreeMap<>();

        for (var registro : criterios.entrySet()) {
            Long clienteId = registro.getKey();

            Map<TipoOportunidade, StatusCriterio> criteriosCliente =
                    registro.getValue();

            Prioridade prioridade = priorizacaoService
                    .classificarPrioridadeComercial(criteriosCliente);

            int confirmados = (int) criteriosCliente.values()
                    .stream()
                    .filter(status -> status == StatusCriterio.CONFIRMADO)
                    .count();

            itens.add(new ItemPriorizacao(
                    clienteId, prioridade, confirmados));

            List<String> evidencias = new ArrayList<>();

            for (TipoOportunidade tipo : TIPOS_COMERCIAIS) {
                StatusCriterio status = criteriosCliente.get(tipo);

                evidencias.add(tipo.name() + ": "
                        + (status == null
                        ? StatusCriterio.INDETERMINADO
                        : status));
            }

            justificativas.put(clienteId, evidencias);
        }

        return montarResposta(dataReferencia, itens, justificativas);
    }

    private PriorizacaoResponse montarResposta(
            LocalDate dataReferencia,
            List<ItemPriorizacao> itens,
            Map<Long, List<String>> justificativas
    ) {
        return new PriorizacaoResponse(
                dataReferencia,
                PERIODO,
                priorizacaoService.ordenarDeterminados(itens),
                priorizacaoService.listarIndeterminados(itens),
                justificativas
        );
    }

    private void validarData(LocalDate dataReferencia) {
        if (dataReferencia == null) {
            throw new RequisicaoInvalidaException("A data de referência é obrigatória.");
        }
    }
}