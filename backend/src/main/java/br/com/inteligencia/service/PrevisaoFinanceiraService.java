package br.com.inteligencia.service;

import br.com.inteligencia.dto.IndicadorFinanceiroResponse;
import br.com.inteligencia.dto.PrevisaoFinanceiraResponse;
import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.dto.integration.PrevisaoRequest;
import br.com.inteligencia.dto.integration.PrevisaoResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.integration.PrevisorFinanceiroAdapter;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.PrevisaoFinanceira;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.PrevisaoFinanceiraRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
public class PrevisaoFinanceiraService {

    private static final Integer PERIODO_MODELO = 30;
    private static final Integer HORIZONTE_MODELO = 30;

    private final ClienteService clienteService;
    private final IndicadorFinanceiroService indicadorFinanceiroService;
    private final PrevisorFinanceiroAdapter previsorFinanceiroAdapter;
    private final PrevisaoFinanceiraRepository previsaoFinanceiraRepository;

    public PrevisaoFinanceiraService(
            ClienteService clienteService,
            IndicadorFinanceiroService indicadorFinanceiroService,
            PrevisorFinanceiroAdapter previsorFinanceiroAdapter,
            PrevisaoFinanceiraRepository previsaoFinanceiraRepository
    ) {
        this.clienteService = clienteService;
        this.indicadorFinanceiroService = indicadorFinanceiroService;
        this.previsorFinanceiroAdapter = previsorFinanceiroAdapter;
        this.previsaoFinanceiraRepository = previsaoFinanceiraRepository;
    }

    @Transactional
    public PrevisaoFinanceiraResponse processar(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        validarParametros(dataReferencia, periodoDias, origemDados);

        Cliente cliente = clienteService.buscarPorId(clienteId);

        IndicadorFinanceiroResponse indicadores = indicadorFinanceiroService.consultar(
                clienteId, dataReferencia, periodoDias, origemDados);

        PrevisaoFinanceira previsao = previsaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
                        clienteId, dataReferencia, periodoDias, origemDados, HORIZONTE_MODELO)
                .orElseGet(PrevisaoFinanceira::new);

        previsao.setCliente(cliente);
        previsao.setDataReferencia(dataReferencia);
        previsao.setPeriodoDias(periodoDias);
        previsao.setOrigemDados(origemDados);
        previsao.setHorizonteDias(HORIZONTE_MODELO);
        previsao.setDataProcessamento(LocalDateTime.now());

        if (!possuiIndicadoresDisponiveis(indicadores)) {
            previsao.setStatus(StatusResultado.DADOS_INSUFICIENTES);
            previsao.setResultadoFinanceiroPrevisto(null);
            previsao.setVersaoModelo(null);

            return PrevisaoFinanceiraResponse.from(
                    previsaoFinanceiraRepository.save(previsao));
        }

        PrevisaoRequest requisicao = new PrevisaoRequest(
                clienteId,
                dataReferencia,
                periodoDias,
                IndicadoresResponse.from(indicadores)
        );

        PrevisaoResponse resultado = previsorFinanceiroAdapter.calcular(requisicao);

        validarResultado(clienteId, dataReferencia, resultado);

        previsao.setStatus(StatusResultado.PROCESSADO);
        previsao.setResultadoFinanceiroPrevisto(resultado.resultadoFinanceiroPrevisto());
        previsao.setVersaoModelo(resultado.versaoModelo());

        return PrevisaoFinanceiraResponse.from(
                previsaoFinanceiraRepository.save(previsao));
    }

    public PrevisaoFinanceiraResponse consultar(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        validarParametros(dataReferencia, periodoDias, origemDados);

        clienteService.buscarPorId(clienteId);

        return previsaoFinanceiraRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDadosAndHorizonteDias(
                        clienteId, dataReferencia, periodoDias, origemDados, HORIZONTE_MODELO)
                .map(PrevisaoFinanceiraResponse::from)
                .orElseThrow(() -> new NaoEncontradoException("Previsão financeira do cliente não encontrada."));
    }

    private void validarParametros(
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        if (dataReferencia == null) {
            throw new RequisicaoInvalidaException("A data de referência deve ser informada.");
        }

        if (!Objects.equals(PERIODO_MODELO, periodoDias)) {
            throw new RequisicaoInvalidaException("O modelo de previsão utiliza uma janela de 30 dias.");
        }

        if (origemDados != OrigemDados.PAGBANK) {
            throw new RequisicaoInvalidaException("O modelo de previsão utiliza indicadores PagBank.");
        }
    }

    private boolean possuiIndicadoresDisponiveis(
            IndicadorFinanceiroResponse indicadores
    ) {
        return indicadores.status() == StatusResultado.PROCESSADO
                && (indicadores.entradas() != null
                || indicadores.saidas() != null
                || indicadores.resultadoFinanceiro() != null
                || indicadores.saldoConsolidado() != null
                || indicadores.saldoMedio() != null
                || indicadores.ticketMedio() != null
                || indicadores.frequenciaTransacional() != null);
    }

    private void validarResultado(
            Long clienteId,
            LocalDate dataReferencia,
            PrevisaoResponse resultado
    ) {
        if (resultado == null
                || !Objects.equals(clienteId, resultado.clienteId())
                || !Objects.equals(dataReferencia, resultado.dataReferencia())
                || !Objects.equals(HORIZONTE_MODELO, resultado.horizonteDias())
                || resultado.resultadoFinanceiroPrevisto() == null
                || resultado.versaoModelo() == null
                || resultado.versaoModelo().isBlank()) {

            throw new ServicoIndisponivelException("O serviço de previsão retornou um resultado inválido.");
        }
    }
}