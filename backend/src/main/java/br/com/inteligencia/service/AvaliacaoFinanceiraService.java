package br.com.inteligencia.service;

import br.com.inteligencia.config.ParametrosKriterion;
import br.com.inteligencia.dto.AvaliacaoFinanceiraResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.*;
import br.com.inteligencia.repository.AvaliacaoFinanceiraRepository;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import br.com.inteligencia.repository.PrevisaoFinanceiraRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class AvaliacaoFinanceiraService {

    private final ClienteService clienteService;
    private final RiscoFinanceiroService riscoFinanceiroService;
    private final IndicadorFinanceiroRepository indicadorFinanceiroRepository;
    private final PrevisaoFinanceiraRepository previsaoFinanceiraRepository;
    private final AvaliacaoFinanceiraRepository avaliacaoFinanceiraRepository;

    public AvaliacaoFinanceiraService(
            ClienteService clienteService,
            RiscoFinanceiroService riscoFinanceiroService,
            IndicadorFinanceiroRepository indicadorFinanceiroRepository,
            PrevisaoFinanceiraRepository previsaoFinanceiraRepository,
            AvaliacaoFinanceiraRepository avaliacaoFinanceiraRepository
    ) {
        this.clienteService = clienteService;
        this.riscoFinanceiroService = riscoFinanceiroService;
        this.indicadorFinanceiroRepository = indicadorFinanceiroRepository;
        this.previsaoFinanceiraRepository = previsaoFinanceiraRepository;
        this.avaliacaoFinanceiraRepository = avaliacaoFinanceiraRepository;
    }

    @Transactional
    public AvaliacaoFinanceiraResponse processar(
            Long clienteId,
            LocalDate dataReferencia
    ) {
        validarData(dataReferencia);

        Cliente cliente = clienteService.buscarPorId(clienteId);

        int periodo = ParametrosKriterion.PERIODO_FINANCEIRO;
        OrigemDados origem = OrigemDados.PAGBANK;

        IndicadorFinanceiro atual = buscarIndicadores(
                clienteId, dataReferencia, periodo);

        IndicadorFinanceiro anterior = buscarIndicadores(
                clienteId, dataReferencia.minusDays(periodo), periodo);

        IndicadorFinanceiro historico = buscarIndicadores(
                clienteId, dataReferencia,
                ParametrosKriterion.PERIODO_INSTABILIDADE);

        BigDecimal previsao = previsaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
                        clienteId, dataReferencia, periodo, origem,
                        ParametrosKriterion.HORIZONTE_PREVISAO)
                .filter(resultado -> resultado.getStatus() == StatusResultado.PROCESSADO)
                .map(PrevisaoFinanceira::getResultadoFinanceiroPrevisto)
                .orElse(null);

        StatusCriterio deficit = riscoFinanceiroService.avaliarDeficitRecorrente(
                atual.getResultadoFinanceiro(),
                anterior.getResultadoFinanceiro());

        StatusCriterio reducaoEntradas = riscoFinanceiroService.avaliarReducaoEntradas(
                atual.getVariacaoEntradas());

        StatusCriterio crescimentoDespesas = riscoFinanceiroService.avaliarCrescimentoDespesas(
                atual.getVariacaoSaidas());

        StatusCriterio reducaoSaldo = riscoFinanceiroService.avaliarReducaoSaldo(
                atual.getSaldoConsolidado(),
                anterior.getSaldoConsolidado());

        StatusCriterio comprometimento = riscoFinanceiroService.avaliarComprometimento(
                atual.getComprometimentoEntradas(),
                atual.getComprometimentoParcelas());

        StatusCriterio instabilidade = riscoFinanceiroService.avaliarInstabilidade(
                historico.getCoeficienteVariacaoRecebimentos());

        StatusCriterio tendencia = riscoFinanceiroService.avaliarTendenciaPreditiva(
                previsao);

        CategoriaRisco classificacao = riscoFinanceiroService.classificarRisco(
                deficit,
                reducaoEntradas,
                crescimentoDespesas,
                reducaoSaldo,
                comprometimento,
                instabilidade,
                tendencia
        );

        List<String> evidencias = List.of(
                "Déficit recorrente: " + deficit
                        + " | Resultado atual: " + atual.getResultadoFinanceiro()
                        + " | Resultado anterior: " + anterior.getResultadoFinanceiro(),

                "Redução das entradas: " + reducaoEntradas
                        + " | Variação: " + atual.getVariacaoEntradas(),

                "Crescimento das despesas: " + crescimentoDespesas
                        + " | Variação: " + atual.getVariacaoSaidas(),

                "Redução do saldo: " + reducaoSaldo
                        + " | Saldo atual: " + atual.getSaldoConsolidado()
                        + " | Saldo anterior: " + anterior.getSaldoConsolidado(),

                "Comprometimento financeiro: " + comprometimento
                        + " | Entradas: " + atual.getComprometimentoEntradas()
                        + " | Parcelas: " + atual.getComprometimentoParcelas(),

                "Instabilidade financeira: " + instabilidade
                        + " | Coeficiente de variação: "
                        + historico.getCoeficienteVariacaoRecebimentos(),

                "Tendência preditiva: " + tendencia
                        + " | Resultado previsto: " + previsao
        );

        AvaliacaoFinanceira avaliacao = avaliacaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                        clienteId, dataReferencia, periodo, origem)
                .orElseGet(AvaliacaoFinanceira::new);

        avaliacao.setCliente(cliente);
        avaliacao.setDataReferencia(dataReferencia);
        avaliacao.setPeriodoDias(periodo);
        avaliacao.setOrigemDados(origem);
        avaliacao.setDataProcessamento(LocalDateTime.now());
        avaliacao.setClassificacao(classificacao.name());
        avaliacao.setStatus(classificacao == CategoriaRisco.INDETERMINADO
                ? StatusResultado.DADOS_INSUFICIENTES
                : StatusResultado.PROCESSADO);

        avaliacao.getEvidencias().clear();
        avaliacao.getEvidencias().addAll(evidencias);

        return AvaliacaoFinanceiraResponse.from(
                avaliacaoFinanceiraRepository.save(avaliacao));
    }

    public AvaliacaoFinanceiraResponse consultar(
            Long clienteId,
            LocalDate dataReferencia
    ) {
        validarData(dataReferencia);
        clienteService.buscarPorId(clienteId);

        return avaliacaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                        clienteId,
                        dataReferencia,
                        ParametrosKriterion.PERIODO_FINANCEIRO,
                        OrigemDados.PAGBANK)
                .map(AvaliacaoFinanceiraResponse::from)
                .orElseThrow(() -> new NaoEncontradoException("Avaliação financeira não encontrada."));
    }

    private IndicadorFinanceiro buscarIndicadores(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias
    ) {
        return indicadorFinanceiroRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                        clienteId, dataReferencia, periodoDias, OrigemDados.PAGBANK)
                .filter(indicador -> indicador.getStatus() == StatusResultado.PROCESSADO)
                .orElseGet(IndicadorFinanceiro::new);
    }

    private void validarData(LocalDate dataReferencia) {
        if (dataReferencia == null) {
            throw new RequisicaoInvalidaException("A data de referência é obrigatória.");
        }
    }
}