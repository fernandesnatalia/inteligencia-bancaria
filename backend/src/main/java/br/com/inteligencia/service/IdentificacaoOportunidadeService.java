package br.com.inteligencia.service;

import br.com.inteligencia.config.ParametrosKriterion;
import br.com.inteligencia.dto.OportunidadeResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.*;
import br.com.inteligencia.repository.AvaliacaoFinanceiraRepository;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import br.com.inteligencia.repository.OportunidadeRepository;
import br.com.inteligencia.repository.PrevisaoFinanceiraRepository;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class IdentificacaoOportunidadeService {

    private static final int PERIODO = ParametrosKriterion.PERIODO_FINANCEIRO;

    private final ClienteService clienteService;
    private final OportunidadeService oportunidadeService;
    private final IndicadorFinanceiroRepository indicadorFinanceiroRepository;
    private final AvaliacaoFinanceiraRepository avaliacaoFinanceiraRepository;
    private final PrevisaoFinanceiraRepository previsaoFinanceiraRepository;
    private final OportunidadeRepository oportunidadeRepository;

    public IdentificacaoOportunidadeService(
            ClienteService clienteService,
            OportunidadeService oportunidadeService,
            IndicadorFinanceiroRepository indicadorFinanceiroRepository,
            AvaliacaoFinanceiraRepository avaliacaoFinanceiraRepository,
            PrevisaoFinanceiraRepository previsaoFinanceiraRepository,
            OportunidadeRepository oportunidadeRepository
    ) {
        this.clienteService = clienteService;
        this.oportunidadeService = oportunidadeService;
        this.indicadorFinanceiroRepository = indicadorFinanceiroRepository;
        this.avaliacaoFinanceiraRepository = avaliacaoFinanceiraRepository;
        this.previsaoFinanceiraRepository = previsaoFinanceiraRepository;
        this.oportunidadeRepository = oportunidadeRepository;
    }

    @Transactional
    public List<OportunidadeResponse> processar(
            Long clienteId,
            LocalDate dataReferencia
    ) {
        validarData(dataReferencia);

        Cliente cliente = clienteService.buscarPorId(clienteId);

        IndicadorFinanceiro atual = buscarIndicadores(
                clienteId, dataReferencia, OrigemDados.PAGBANK);

        IndicadorFinanceiro anterior = buscarIndicadores(
                clienteId, dataReferencia.minusDays(PERIODO), OrigemDados.PAGBANK);

        IndicadorFinanceiro consolidado = cliente.isOpenFinance()
                ? buscarIndicadores(clienteId, dataReferencia, OrigemDados.CONSOLIDADA)
                : new IndicadorFinanceiro();

        CategoriaRisco risco = avaliacaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                        clienteId, dataReferencia, PERIODO, OrigemDados.PAGBANK)
                .map(avaliacao -> CategoriaRisco.valueOf(avaliacao.getClassificacao()))
                .orElse(CategoriaRisco.INDETERMINADO);

        BigDecimal previsao = previsaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
                        clienteId, dataReferencia, PERIODO, OrigemDados.PAGBANK,
                        ParametrosKriterion.HORIZONTE_PREVISAO)
                .filter(resultado -> resultado.getStatus() == StatusResultado.PROCESSADO)
                .map(resultado -> resultado.getResultadoFinanceiroPrevisto())
                .orElse(null);

        List<OportunidadeResponse> resultados = new ArrayList<>();

        resultados.add(salvar(
                cliente, dataReferencia, OrigemDados.PAGBANK,
                TipoOportunidade.ORGANIZACAO_FINANCEIRA,
                oportunidadeService.avaliarOrganizacaoFinanceira(
                        atual.getResultadoFinanceiro(),
                        anterior.getResultadoFinanceiro(),
                        atual.getComprometimentoEntradas()),
                "Avaliação da necessidade de organização financeira.",
                List.of(
                        "Resultado atual: " + atual.getResultadoFinanceiro(),
                        "Resultado anterior: " + anterior.getResultadoFinanceiro(),
                        "Comprometimento das entradas: " + atual.getComprometimentoEntradas()
                )
        ));

        resultados.add(salvar(
                cliente, dataReferencia, OrigemDados.CONSOLIDADA,
                TipoOportunidade.CENTRALIZACAO_BANCARIA,
                oportunidadeService.avaliarCentralizacaoBancaria(
                        cliente.isOpenFinance(),
                        consolidado.getStatus() == StatusResultado.PROCESSADO,
                        consolidado.getSaldoConsolidado(),
                        consolidado.getDistribuicaoRecursosInstituicao()),
                "Avaliação do potencial de centralização bancária.",
                List.of(
                        "Consentimento Open Finance: " + cliente.isOpenFinance(),
                        "Saldo consolidado: " + consolidado.getSaldoConsolidado(),
                        "Distribuição dos recursos: " + consolidado.getDistribuicaoRecursosInstituicao()
                )
        ));

        resultados.add(salvar(
                cliente, dataReferencia, OrigemDados.PAGBANK,
                TipoOportunidade.CRESCIMENTO_CAPACIDADE_FINANCEIRA,
                oportunidadeService.avaliarCrescimentoCapacidadeFinanceira(
                        atual.getVariacaoEntradas(),
                        anterior.getEntradas(),
                        atual.getResultadoFinanceiro(),
                        atual.getCapacidadePoupanca()),
                "Avaliação do crescimento da capacidade financeira.",
                List.of(
                        "Variação das entradas: " + atual.getVariacaoEntradas(),
                        "Entradas anteriores: " + anterior.getEntradas(),
                        "Resultado financeiro: " + atual.getResultadoFinanceiro(),
                        "Capacidade de poupança: " + atual.getCapacidadePoupanca()
                )
        ));

        resultados.add(salvar(
                cliente, dataReferencia, OrigemDados.PAGBANK,
                TipoOportunidade.FORMACAO_RESERVAS,
                oportunidadeService.avaliarFormacaoReservas(
                        atual.getResultadoFinanceiro(),
                        anterior.getResultadoFinanceiro(),
                        atual.getCapacidadePoupanca(),
                        atual.getSaldoConsolidado()),
                "Avaliação da capacidade de formação de reservas.",
                List.of(
                        "Resultado atual: " + atual.getResultadoFinanceiro(),
                        "Resultado anterior: " + anterior.getResultadoFinanceiro(),
                        "Capacidade de poupança: " + atual.getCapacidadePoupanca(),
                        "Saldo consolidado: " + atual.getSaldoConsolidado()
                )
        ));

        resultados.add(salvar(
                cliente, dataReferencia, OrigemDados.PAGBANK,
                TipoOportunidade.ACOMPANHAMENTO_PREVENTIVO,
                oportunidadeService.avaliarAcompanhamentoPreventivo(risco, previsao),
                "Avaliação da necessidade de acompanhamento preventivo.",
                List.of(
                        "Risco financeiro: " + risco,
                        "Resultado financeiro previsto: " + previsao
                )
        ));

        return resultados;
    }

    public List<OportunidadeResponse> consultar(
            Long clienteId,
            LocalDate dataReferencia
    ) {
        validarData(dataReferencia);

        Cliente cliente = clienteService.buscarPorId(clienteId);

        List<OportunidadeResponse> resultados = oportunidadeRepository
                .findAllByCliente_IdAndDataReferenciaAndPeriodoDiasOrderByCategoriaAsc(
                        clienteId, dataReferencia, PERIODO)
                .stream()
                .filter(oportunidade -> oportunidade.getOrigemDados() != OrigemDados.CONSOLIDADA
                        || cliente.isOpenFinance())
                .map(OportunidadeResponse::from)
                .toList();

        if (resultados.isEmpty()) {
            throw new NaoEncontradoException("Avaliações de oportunidades não encontradas.");
        }

        var autenticacao = SecurityContextHolder.getContext().getAuthentication();

        if (autenticacao != null
                && autenticacao.getPrincipal() instanceof Usuario usuario
                && usuario.getPerfil() == PerfilAcesso.ANALISTA_DE_NEGOCIOS) {

            return resultados.stream()
                    .filter(oportunidade -> !TipoOportunidade.ACOMPANHAMENTO_PREVENTIVO
                            .name().equals(oportunidade.categoria()))
                    .toList();
        }

        return resultados;
    }

    private OportunidadeResponse salvar(
            Cliente cliente,
            LocalDate dataReferencia,
            OrigemDados origem,
            TipoOportunidade tipo,
            StatusCriterio criterio,
            String justificativa,
            List<String> evidencias
    ) {
        Oportunidade oportunidade = oportunidadeRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndCategoria(
                        cliente.getId(), dataReferencia, PERIODO, origem, tipo.name())
                .orElseGet(Oportunidade::new);

        oportunidade.setCliente(cliente);
        oportunidade.setDataReferencia(dataReferencia);
        oportunidade.setPeriodoDias(PERIODO);
        oportunidade.setOrigemDados(origem);
        oportunidade.setCategoria(tipo.name());
        oportunidade.setStatusCriterio(criterio);
        oportunidade.setJustificativa(justificativa + " Resultado: " + criterio);
        oportunidade.setDataProcessamento(LocalDateTime.now());

        oportunidade.setStatus(criterio == StatusCriterio.INDETERMINADO
                ? StatusResultado.DADOS_INSUFICIENTES
                : StatusResultado.PROCESSADO);

        oportunidade.getEvidencias().clear();
        oportunidade.getEvidencias().addAll(evidencias);

        return OportunidadeResponse.from(
                oportunidadeRepository.save(oportunidade));
    }

    private IndicadorFinanceiro buscarIndicadores(
            Long clienteId,
            LocalDate dataReferencia,
            OrigemDados origem
    ) {
        return indicadorFinanceiroRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                        clienteId, dataReferencia, PERIODO, origem)
                .filter(indicador -> indicador.getStatus() == StatusResultado.PROCESSADO)
                .orElseGet(IndicadorFinanceiro::new);
    }

    private void validarData(LocalDate dataReferencia) {
        if (dataReferencia == null) {
            throw new RequisicaoInvalidaException("A data de referência é obrigatória.");
        }
    }
}