package br.com.inteligencia.service;

import br.com.inteligencia.dto.IndicadorFinanceiroResponse;
import br.com.inteligencia.dto.SegmentacaoClienteResponse;
import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.dto.integration.SegmentoRequest;
import br.com.inteligencia.dto.integration.SegmentoResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.integration.SegmentadorClientesAdapter;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.SegmentacaoCliente;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.SegmentacaoClienteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
@Transactional(readOnly = true)
public class SegmentacaoClienteService {

    private static final Integer PERIODO_MODELO = 90;

    private final ClienteService clienteService;
    private final IndicadorFinanceiroService indicadorFinanceiroService;
    private final SegmentadorClientesAdapter segmentadorClientesAdapter;
    private final SegmentacaoClienteRepository segmentacaoClienteRepository;

    public SegmentacaoClienteService(
            ClienteService clienteService,
            IndicadorFinanceiroService indicadorFinanceiroService,
            SegmentadorClientesAdapter segmentadorClientesAdapter,
            SegmentacaoClienteRepository segmentacaoClienteRepository
    ) {
        this.clienteService = clienteService;
        this.indicadorFinanceiroService = indicadorFinanceiroService;
        this.segmentadorClientesAdapter = segmentadorClientesAdapter;
        this.segmentacaoClienteRepository = segmentacaoClienteRepository;
    }

    @Transactional
    public SegmentacaoClienteResponse processar(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        validarParametros(dataReferencia, periodoDias, origemDados);

        Cliente cliente = clienteService.buscarPorId(clienteId);

        IndicadorFinanceiroResponse indicadores = indicadorFinanceiroService.consultar(
                clienteId, dataReferencia, periodoDias, origemDados);

        SegmentoResponse resultado = null;

        if (possuiIndicadoresDisponiveis(indicadores)) {
            SegmentoRequest requisicao = new SegmentoRequest(
                    clienteId, dataReferencia, periodoDias,
                    IndicadoresResponse.from(indicadores));

            resultado = segmentadorClientesAdapter.classificar(requisicao);

            validarResultado(clienteId, dataReferencia, periodoDias, resultado);
        }

        return persistir(cliente, dataReferencia, periodoDias, origemDados, resultado);
    }

    @Transactional
    public int processarLote(
            List<Cliente> clientes,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        validarParametros(dataReferencia, periodoDias, origemDados);

        List<Cliente> clientesElegiveis = new ArrayList<>();
        List<SegmentoRequest> requisicoes = new ArrayList<>();

        for (Cliente cliente : clientes) {
            IndicadorFinanceiroResponse indicadores = indicadorFinanceiroService.consultar(
                    cliente.getId(), dataReferencia, periodoDias, origemDados);

            if (!possuiIndicadoresDisponiveis(indicadores)) {
                persistir(cliente, dataReferencia, periodoDias, origemDados, null);
                continue;
            }

            clientesElegiveis.add(cliente);

            requisicoes.add(new SegmentoRequest(
                    cliente.getId(), dataReferencia, periodoDias,
                    IndicadoresResponse.from(indicadores)));
        }

        if (!requisicoes.isEmpty()) {
            List<SegmentoResponse> resultados =
                    segmentadorClientesAdapter.classificarLote(requisicoes);

            for (int i = 0; i < resultados.size(); i++) {
                Cliente cliente = clientesElegiveis.get(i);
                SegmentoResponse resultado = resultados.get(i);

                validarResultado(
                        cliente.getId(), dataReferencia, periodoDias, resultado);

                persistir(cliente, dataReferencia, periodoDias, origemDados, resultado);
            }
        }

        return clientes.size();
    }

    private SegmentacaoClienteResponse persistir(
            Cliente cliente,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados,
            SegmentoResponse resultado
    ) {
        SegmentacaoCliente segmentacao = segmentacaoClienteRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                        cliente.getId(), dataReferencia, periodoDias, origemDados)
                .orElseGet(SegmentacaoCliente::new);

        segmentacao.setCliente(cliente);
        segmentacao.setDataReferencia(dataReferencia);
        segmentacao.setPeriodoDias(periodoDias);
        segmentacao.setOrigemDados(origemDados);
        segmentacao.setDataProcessamento(LocalDateTime.now());

        if (resultado == null) {
            segmentacao.setStatus(StatusResultado.DADOS_INSUFICIENTES);
            segmentacao.setCluster(null);
            segmentacao.setSegmento(null);
            segmentacao.setVersaoModelo(null);
        } else {
            segmentacao.setStatus(StatusResultado.PROCESSADO);
            segmentacao.setCluster(resultado.cluster());
            segmentacao.setSegmento(resultado.segmento());
            segmentacao.setVersaoModelo(resultado.versaoModelo());
        }

        return SegmentacaoClienteResponse.from(
                segmentacaoClienteRepository.save(segmentacao));
    }

    public SegmentacaoClienteResponse consultar(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        validarParametros(dataReferencia, periodoDias, origemDados);

        clienteService.buscarPorId(clienteId);

        return segmentacaoClienteRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                        clienteId, dataReferencia, periodoDias, origemDados)
                .map(SegmentacaoClienteResponse::from)
                .orElseThrow(() -> new NaoEncontradoException("Segmentação do cliente não encontrada."));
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
            throw new RequisicaoInvalidaException("O modelo de segmentação utiliza uma janela de 90 dias.");
        }

        if (origemDados != OrigemDados.PAGBANK) {
            throw new RequisicaoInvalidaException("O modelo de segmentação utiliza indicadores PagBank.");
        }
    }

    private boolean possuiIndicadoresDisponiveis(
            IndicadorFinanceiroResponse indicadores
    ) {
        return indicadores.status() == StatusResultado.PROCESSADO
                && (indicadores.entradas() != null
                || indicadores.saidas() != null
                || indicadores.saldoConsolidado() != null
                || indicadores.ticketMedio() != null
                || indicadores.frequenciaTransacional() != null);
    }

    private void validarResultado(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            SegmentoResponse resultado
    ) {
        if (resultado == null
                || !Objects.equals(clienteId, resultado.clienteId())
                || !Objects.equals(dataReferencia, resultado.dataReferencia())
                || !Objects.equals(periodoDias, resultado.periodoDias())
                || resultado.cluster() == null
                || resultado.cluster() < 0
                || resultado.segmento() == null
                || resultado.segmento().isBlank()
                || resultado.versaoModelo() == null
                || resultado.versaoModelo().isBlank()) {

            throw new ServicoIndisponivelException("O serviço de segmentação retornou um resultado inválido.");
        }
    }
}