package br.com.inteligencia.service;

import br.com.inteligencia.dto.IndicadorFinanceiroResponse;
import br.com.inteligencia.dto.ProcessamentoRequest;
import br.com.inteligencia.dto.ProcessamentoResponse;
import br.com.inteligencia.dto.integration.IndicadoresRequest;
import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.dto.integration.TransacaoIndicadoresRequest;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.integration.CalculadoraIndicadoresAdapter;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;

@Service
public class ProcessamentoService {

    private static final List<Integer> PERIODOS_PERMITIDOS = List.of(30, 90, 180);

    private final ClienteService clienteService;
    private final TransacaoService transacaoService;
    private final CalculadoraIndicadoresAdapter calculadoraIndicadoresAdapter;
    private final IndicadorFinanceiroService indicadorFinanceiroService;
    private final IndicadorFinanceiroRepository indicadorFinanceiroRepository;

    public ProcessamentoService(
            ClienteService clienteService,
            TransacaoService transacaoService,
            CalculadoraIndicadoresAdapter calculadoraIndicadoresAdapter,
            IndicadorFinanceiroService indicadorFinanceiroService,
            IndicadorFinanceiroRepository indicadorFinanceiroRepository
    ) {
        this.clienteService = clienteService;
        this.transacaoService = transacaoService;
        this.calculadoraIndicadoresAdapter = calculadoraIndicadoresAdapter;
        this.indicadorFinanceiroService = indicadorFinanceiroService;
        this.indicadorFinanceiroRepository = indicadorFinanceiroRepository;
    }

    public ProcessamentoResponse processar(ProcessamentoRequest request) {
        validar(request);
        int totalAtualizados = 0;
        List<Cliente> clientes = clienteService.listarEntidades();

        for (Cliente cliente : clientes) {
            List<TransacaoIndicadoresRequest> transacoesAutorizadas =
                    transacaoService.listarParaIndicadores(cliente.getId());

            List<TransacaoIndicadoresRequest> transacoesPagBank = transacoesAutorizadas
                    .stream()
                    .filter(transacao -> "PAGBANK".equals(transacao.instituicao()))
                    .toList();

            calcularEPersistir(cliente, request, OrigemDados.PAGBANK, transacoesPagBank);
            totalAtualizados++;

            if (cliente.isOpenFinance()) {
                calcularEPersistir(
                        cliente, request, OrigemDados.CONSOLIDADA, transacoesAutorizadas);
                totalAtualizados++;
            }
        }

        return new ProcessamentoResponse(
                clientes.size(),
                totalAtualizados,
                request.dataReferencia(),
                request.periodoDias()
        );
    }

    @Transactional(readOnly = true)
    public IndicadorFinanceiroResponse consultar(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados
    ) {
        validarPeriodo(periodoDias);
        Cliente cliente = clienteService.buscarPorId(clienteId);
        if (origemDados == OrigemDados.CONSOLIDADA && !cliente.isOpenFinance()) {
            throw new RequisicaoInvalidaException(
                    "A consulta consolidada exige consentimento Open Finance válido.");
        }

        IndicadorFinanceiro indicador = indicadorFinanceiroRepository
                .findFirstByCliente_IdAndOrigemDadosAndPeriodoDiasAndDataReferenciaLessThanEqualOrderByDataReferenciaDesc(
                        clienteId, origemDados, periodoDias, dataReferencia)
                .orElseThrow(() -> new NaoEncontradoException(
                        "Não há indicadores calculados para os parâmetros informados."));
        return IndicadorFinanceiroResponse.from(indicador);
    }

    private void calcularEPersistir(
            Cliente cliente,
            ProcessamentoRequest request,
            OrigemDados origemDados,
            List<TransacaoIndicadoresRequest> transacoes
    ) {
        IndicadoresRequest requisicao = new IndicadoresRequest(
                cliente.getId(),
                request.dataReferencia(),
                request.periodoDias(),
                request.inicioHistoricoDisponivel(),
                request.fimHistoricoDisponivel(),
                transacoes
        );
        IndicadoresResponse resultado = calculadoraIndicadoresAdapter.calcular(requisicao);
        indicadorFinanceiroService.persistir(
                cliente.getId(), request.dataReferencia(), request.periodoDias(),
                origemDados, resultado);
    }

    private void validar(ProcessamentoRequest request) {
        validarPeriodo(request.periodoDias());
        if (request.inicioHistoricoDisponivel() != null
                && request.fimHistoricoDisponivel() != null
                && request.inicioHistoricoDisponivel().isAfter(request.fimHistoricoDisponivel())) {
            throw new RequisicaoInvalidaException(
                    "O início do histórico não pode ser posterior ao fim do histórico.");
        }
    }

    private void validarPeriodo(Integer periodoDias) {
        if (!PERIODOS_PERMITIDOS.contains(periodoDias)) {
            throw new RequisicaoInvalidaException(
                    "O período deve ser 30, 90 ou 180 dias.");
        }
    }
}
