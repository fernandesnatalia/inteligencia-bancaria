package br.com.inteligencia.service;

import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.dto.integration.IndicadoresRequest;
import br.com.inteligencia.dto.integration.TransacaoIndicadoresRequest;
import br.com.inteligencia.dto.IndicadorFinanceiroResponse;
import br.com.inteligencia.integration.CalculadoraIndicadoresAdapter;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.Transacao;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Objects;
import java.util.List;
import java.util.Map;

@Service
public class IndicadorFinanceiroService {

    public static final List<Integer> PERIODOS_VALIDOS = List.of(30, 90, 180);

    private final IndicadorFinanceiroRepository indicadorFinanceiroRepository;
    private final ClienteService clienteService;
    private final TransacaoService transacaoService;
    private final CalculadoraIndicadoresAdapter calculadoraIndicadoresAdapter;

    public IndicadorFinanceiroService(
            IndicadorFinanceiroRepository indicadorFinanceiroRepository,
            ClienteService clienteService,
            TransacaoService transacaoService,
            CalculadoraIndicadoresAdapter calculadoraIndicadoresAdapter
    ) {
        this.indicadorFinanceiroRepository = indicadorFinanceiroRepository;
        this.clienteService = clienteService;
        this.transacaoService = transacaoService;
        this.calculadoraIndicadoresAdapter = calculadoraIndicadoresAdapter;
    }

    @Transactional
    public IndicadorFinanceiro processar(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        Cliente cliente = validarParametros(clienteId, periodoDias, origemDados);

        List<Transacao> transacoes = transacaoService.listarPorCliente(clienteId)
                .stream()
                .filter(transacao -> origemDados == OrigemDados.CONSOLIDADA
                        || transacao.getInstituicaoOrigem() == InstituicaoFinanceira.PAGBANK)
                .filter(transacao -> !transacao.getDataHora().toLocalDate().isAfter(dataReferencia))
                .toList();

        LocalDate inicioHistorico = transacoes.stream()
                .map(transacao -> transacao.getDataHora().toLocalDate())
                .min(LocalDate::compareTo)
                .orElse(null);

        LocalDate fimHistorico = transacoes.stream()
                .map(transacao -> transacao.getDataHora().toLocalDate())
                .max(LocalDate::compareTo)
                .orElse(null);

        IndicadoresRequest request = new IndicadoresRequest(
                clienteId,
                dataReferencia,
                periodoDias,
                inicioHistorico,
                fimHistorico,
                transacoes.stream()
                        .map(TransacaoIndicadoresRequest::from)
                        .toList()
        );

        IndicadoresResponse response = calculadoraIndicadoresAdapter.calcular(request);

        return salvarResultado(cliente, dataReferencia, periodoDias, origemDados, response);
    }

    @Transactional(readOnly = true)
    public IndicadorFinanceiroResponse consultar(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        validarParametros(clienteId, periodoDias, origemDados);

        return indicadorFinanceiroRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(clienteId, dataReferencia, periodoDias, origemDados)
                .map(IndicadorFinanceiroResponse::from)
                .orElseThrow(() -> new NaoEncontradoException("Indicadores financeiros não encontrados."));
    }

    @Transactional
    public IndicadorFinanceiro persistir(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados,
            IndicadoresResponse response
    ) {
        Cliente cliente = validarParametros(clienteId, periodoDias, origemDados);

        return salvarResultado(cliente, dataReferencia, periodoDias, origemDados, response);
    }

    private Cliente validarParametros(
            Long clienteId,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        Cliente cliente = clienteService.buscarPorId(clienteId);

        if (periodoDias == null || !PERIODOS_VALIDOS.contains(periodoDias)) {
            throw new RequisicaoInvalidaException("O período deve ser de 30, 90 ou 180 dias.");
        }

        if (origemDados == OrigemDados.CONSOLIDADA && !cliente.isOpenFinance()) {
            throw new RequisicaoInvalidaException("O cliente não possui consentimento Open Finance.");
        }

        return cliente;
    }

    private IndicadorFinanceiro salvarResultado(
            Cliente cliente,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados,
            IndicadoresResponse response
    ) {
        if (response == null
                || !Objects.equals(cliente.getId(), response.clienteId())
                || !Objects.equals(dataReferencia, response.dataReferencia())
                || !Objects.equals(periodoDias, response.periodoDias())) {

            throw new ServicoIndisponivelException("O serviço de indicadores retornou dados incompatíveis.");
        }

        IndicadorFinanceiro indicador = indicadorFinanceiroRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(cliente.getId(), dataReferencia, periodoDias, origemDados)
                .orElseGet(IndicadorFinanceiro::new);

        indicador.setCliente(cliente);
        indicador.setDataReferencia(dataReferencia);
        indicador.setPeriodoDias(periodoDias);
        indicador.setOrigemDados(origemDados);
        indicador.setDataProcessamento(LocalDateTime.now());

        indicador.setStatus(
                response.frequenciaTransacional() == null
                        ? StatusResultado.DADOS_INSUFICIENTES
                        : StatusResultado.PROCESSADO
        );

        indicador.setEntradas(response.entradas());
        indicador.setSaidas(response.saidas());
        indicador.setResultadoFinanceiro(response.resultadoFinanceiro());
        indicador.setSaldoConsolidado(response.saldoConsolidado());
        indicador.setSaldoMedio(response.saldoMedio());
        indicador.setComprometimentoEntradas(response.comprometimentoEntradas());
        indicador.setVariacaoEntradas(response.variacaoEntradas());
        indicador.setVariacaoSaidas(response.variacaoSaidas());
        indicador.setCapacidadePoupanca(response.capacidadePoupanca());
        indicador.setTicketMedio(response.ticketMedio());
        indicador.setFrequenciaTransacional(response.frequenciaTransacional());

        indicador.setDistribuicaoDespesas(copiarMapa(response.distribuicaoDespesas()));

        indicador.setDistribuicaoRecursosInstituicao(copiarMapa(response.distribuicaoRecursosInstituicao()));

        indicador.setFrequenciaRecebimentosRecorrentes(response.frequenciaRecebimentosRecorrentes());

        indicador.setCoeficienteVariacaoRecebimentos(response.coeficienteVariacaoRecebimentos());

        indicador.setTotalPagamentosParcelas(response.totalPagamentosParcelas());
        indicador.setComprometimentoParcelas(response.comprometimentoParcelas());

        return indicadorFinanceiroRepository.save(indicador);
    }

    private <K, V> Map<K, V> copiarMapa(Map<K, V> mapa) {
        return mapa == null ? new HashMap<>() : new HashMap<>(mapa);
    }
}