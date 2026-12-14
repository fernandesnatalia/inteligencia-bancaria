package br.com.inteligencia.service;

import br.com.inteligencia.dto.ProcessamentoRequest;
import br.com.inteligencia.dto.ProcessamentoResponse;
import br.com.inteligencia.dto.integration.IndicadoresRequest;
import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.dto.integration.TransacaoIndicadoresRequest;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.integration.CalculadoraIndicadoresAdapter;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import org.springframework.stereotype.Service;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Service
public class ProcessamentoService {

    private static final List<Integer> PERIODOS_PERMITIDOS = List.of(0, 30, 90, 180);
    private static final int TAMANHO_LOTE = 10;

    private final ClienteService clienteService;
    private final TransacaoService transacaoService;
    private final CalculadoraIndicadoresAdapter calculadoraIndicadoresAdapter;
    private final IndicadorFinanceiroService indicadorFinanceiroService;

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
    }

    public ProcessamentoResponse processar(ProcessamentoRequest request) {
        validar(request);

        List<Cliente> clientes = clienteService.listarEntidades();

        List<IndicadoresRequest> requisicoes = new ArrayList<>();
        List<OrigemDados> origens = new ArrayList<>();

        for (Cliente cliente : clientes) {
            List<TransacaoIndicadoresRequest> transacoesAutorizadas =
                    transacaoService.listarParaIndicadores(cliente.getId());

            List<TransacaoIndicadoresRequest> transacoesPagBank = transacoesAutorizadas
                    .stream()
                    .filter(transacao -> "PAGBANK".equals(transacao.instituicao()))
                    .toList();

            requisicoes.add(criarRequisicao(cliente, request, transacoesPagBank));
            origens.add(OrigemDados.PAGBANK);

            if (cliente.isOpenFinance()) {
                requisicoes.add(criarRequisicao(cliente, request, transacoesAutorizadas));
                origens.add(OrigemDados.CONSOLIDADA);
            }
        }

        for (int i = 0; i < requisicoes.size(); i += TAMANHO_LOTE) {
            int fim = Math.min(i + TAMANHO_LOTE, requisicoes.size());

            List<IndicadoresRequest> lote = requisicoes.subList(i, fim);

            List<IndicadoresResponse> resultados =
                    calculadoraIndicadoresAdapter.calcularLote(lote);

            for (int j = 0; j < resultados.size(); j++) {
                IndicadoresRequest requisicao = lote.get(j);
                IndicadoresResponse resultado = resultados.get(j);

                validarResultado(requisicao, resultado);

                indicadorFinanceiroService.persistir(
                        requisicao.clienteId(),
                        requisicao.dataReferencia(),
                        requisicao.periodoDias(),
                        origens.get(i + j),
                        resultado
                );
            }
        }

        return new ProcessamentoResponse(
                clientes.size(),
                requisicoes.size(),
                request.dataReferencia(),
                request.periodoDias()
        );
    }

    private IndicadoresRequest criarRequisicao(
            Cliente cliente,
            ProcessamentoRequest request,
            List<TransacaoIndicadoresRequest> transacoes
    ) {
        return new IndicadoresRequest(
                cliente.getId(),
                request.dataReferencia(),
                request.periodoDias(),
                request.inicioHistoricoDisponivel(),
                request.fimHistoricoDisponivel(),
                transacoes
        );
    }

    private void validarResultado(
            IndicadoresRequest requisicao,
            IndicadoresResponse resultado
    ) {
        if (resultado == null
                || !Objects.equals(requisicao.clienteId(), resultado.clienteId())
                || !Objects.equals(requisicao.dataReferencia(), resultado.dataReferencia())
                || !Objects.equals(requisicao.periodoDias(), resultado.periodoDias())) {
            throw new ServicoIndisponivelException("O serviço de indicadores retornou um resultado inválido.");
        }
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
            throw new RequisicaoInvalidaException("O período deve ser 0 (histórico completo), 30, 90 ou 180 dias.");
        }
    }
}