package br.com.inteligencia.service;

import br.com.inteligencia.dto.CarteiraIndicadoresResponse;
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
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;

@Service
public class IndicadorFinanceiroService {

    public static final List<Integer> PERIODOS_VALIDOS = List.of(0, 30, 90, 180);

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

    @Transactional(readOnly = true)
    public CarteiraIndicadoresResponse consultarCarteira(
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        if (periodoDias == null || !PERIODOS_VALIDOS.contains(periodoDias)) {
            throw new RequisicaoInvalidaException("O período deve ser 0 (histórico completo), 30, 90 ou 180 dias.");
        }

        List<IndicadorFinanceiro> indicadores = indicadorFinanceiroRepository
                .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                        dataReferencia, periodoDias, origemDados)
                .stream()
                .filter(indicador -> origemDados != OrigemDados.CONSOLIDADA
                        || indicador.getCliente().isOpenFinance())
                .toList();

        if (indicadores.isEmpty()) {
            throw new NaoEncontradoException("Indicadores da carteira não encontrados.");
        }

        BigDecimal entradas = somar(indicadores, IndicadorFinanceiro::getEntradas);
        BigDecimal saidas = somar(indicadores, IndicadorFinanceiro::getSaidas);
        BigDecimal resultado = somar(indicadores, IndicadorFinanceiro::getResultadoFinanceiro);
        BigDecimal saldo = somar(indicadores, IndicadorFinanceiro::getSaldoConsolidado);
        BigDecimal saldoMedio = somar(indicadores, IndicadorFinanceiro::getSaldoMedio);
        BigDecimal parcelas = somar(indicadores, IndicadorFinanceiro::getTotalPagamentosParcelas);
        Integer frequenciaTransacional = somarInteiros(
                indicadores, IndicadorFinanceiro::getFrequenciaTransacional);

        return new CarteiraIndicadoresResponse(
                dataReferencia,
                periodoDias,
                origemDados,
                indicadores.stream().map(IndicadorFinanceiro::getDataProcessamento)
                        .max(LocalDateTime::compareTo).orElse(null),
                indicadores.size(),
                entradas,
                saidas,
                resultado,
                saldo,
                saldoMedio,
                percentual(saidas, entradas),
                media(indicadores, IndicadorFinanceiro::getVariacaoEntradas),
                media(indicadores, IndicadorFinanceiro::getVariacaoSaidas),
                percentual(resultado, entradas),
                ticketMedio(indicadores, frequenciaTransacional),
                frequenciaTransacional,
                mesclarDistribuicoes(indicadores,
                        IndicadorFinanceiro::getDistribuicaoDespesas,
                        IndicadorFinanceiro::getSaidas),
                mesclarDistribuicoes(indicadores,
                        IndicadorFinanceiro::getDistribuicaoRecursosInstituicao,
                        IndicadorFinanceiro::getSaldoConsolidado),
                media(indicadores, IndicadorFinanceiro::getFrequenciaRecebimentosRecorrentes),
                media(indicadores, IndicadorFinanceiro::getCoeficienteVariacaoRecebimentos),
                parcelas,
                percentual(parcelas, entradas)
        );
    }

    private BigDecimal somar(
            List<IndicadorFinanceiro> indicadores,
            Function<IndicadorFinanceiro, BigDecimal> obter
    ) {
        return indicadores.stream().map(obter).filter(Objects::nonNull)
                .reduce(BigDecimal::add).orElse(null);
    }

    private Integer somarInteiros(
            List<IndicadorFinanceiro> indicadores,
            Function<IndicadorFinanceiro, Integer> obter
    ) {
        return indicadores.stream().map(obter).filter(Objects::nonNull)
                .reduce(Integer::sum).orElse(null);
    }

    private BigDecimal media(
            List<IndicadorFinanceiro> indicadores,
            Function<IndicadorFinanceiro, BigDecimal> obter
    ) {
        List<BigDecimal> valores = indicadores.stream().map(obter)
                .filter(Objects::nonNull).toList();
        if (valores.isEmpty()) {
            return null;
        }
        return valores.stream().reduce(BigDecimal::add).orElseThrow()
                .divide(BigDecimal.valueOf(valores.size()), 8, RoundingMode.HALF_UP);
    }

    private BigDecimal percentual(BigDecimal numerador, BigDecimal denominador) {
        if (numerador == null || denominador == null || denominador.signum() == 0) {
            return null;
        }
        return numerador.multiply(BigDecimal.valueOf(100))
                .divide(denominador, 8, RoundingMode.HALF_UP);
    }

    private BigDecimal ticketMedio(List<IndicadorFinanceiro> indicadores, Integer totalTransacoes) {
        if (totalTransacoes == null || totalTransacoes == 0) {
            return null;
        }
        BigDecimal totalPonderado = indicadores.stream()
                .filter(i -> i.getTicketMedio() != null && i.getFrequenciaTransacional() != null)
                .map(i -> i.getTicketMedio().multiply(BigDecimal.valueOf(i.getFrequenciaTransacional())))
                .reduce(BigDecimal::add).orElse(null);
        return totalPonderado == null ? null
                : totalPonderado.divide(BigDecimal.valueOf(totalTransacoes), 8, RoundingMode.HALF_UP);
    }

    private Map<String, BigDecimal> mesclarDistribuicoes(
            List<IndicadorFinanceiro> indicadores,
            Function<IndicadorFinanceiro, Map<String, BigDecimal>> obterDistribuicao,
            Function<IndicadorFinanceiro, BigDecimal> obterPeso
    ) {
        Map<String, BigDecimal> valoresPonderados = new HashMap<>();
        BigDecimal pesoTotal = BigDecimal.ZERO;
        for (IndicadorFinanceiro indicador : indicadores) {
            Map<String, BigDecimal> distribuicao = obterDistribuicao.apply(indicador);
            BigDecimal peso = obterPeso.apply(indicador);
            if (distribuicao == null || peso == null || peso.signum() <= 0) {
                continue;
            }
            distribuicao.forEach((chave, percentual) -> {
                if (percentual != null) {
                    valoresPonderados.merge(chave, percentual.multiply(peso), BigDecimal::add);
                }
            });
            pesoTotal = pesoTotal.add(peso);
        }
        if (pesoTotal.signum() == 0) {
            return Map.of();
        }
        Map<String, BigDecimal> resultado = new HashMap<>();
        BigDecimal divisor = pesoTotal;
        valoresPonderados.forEach((chave, valor) -> resultado.put(
                chave, valor.divide(divisor, 8, RoundingMode.HALF_UP)));
        return resultado;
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

    @Transactional(readOnly = true)
    public LocalDate buscarUltimaDataReferencia(
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        return indicadorFinanceiroRepository
                .findTopByPeriodoDiasAndOrigemDadosAndStatusInOrderByDataReferenciaDesc(periodoDias, origemDados,
                        List.of(StatusResultado.PROCESSADO, StatusResultado.DADOS_INSUFICIENTES))
                .map(IndicadorFinanceiro::getDataReferencia)
                .orElseThrow(() -> new NaoEncontradoException("Nenhuma referência encontrada para os filtros informados.")
                );
    }

    private <K, V> Map<K, V> copiarMapa(Map<K, V> mapa) {
        return mapa == null ? new HashMap<>() : new HashMap<>(mapa);
    }

}
