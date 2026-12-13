package br.com.inteligencia.service;

import br.com.inteligencia.config.ParametrosKriterion;
import br.com.inteligencia.dto.ProcessamentoEstrategicoRequest;
import br.com.inteligencia.dto.ProcessamentoEstrategicoResponse;
import br.com.inteligencia.dto.ProcessamentoRequest;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.InstituicaoFinanceira;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.Transacao;
import br.com.inteligencia.repository.TransacaoRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;

@Service
public class ProcessamentoEstrategicoService {

    private final ProcessamentoService processamentoService;
    private final ClienteService clienteService;
    private final TransacaoRepository transacaoRepository;
    private final AvaliacaoFraudeService avaliacaoFraudeService;
    private final SegmentacaoClienteService segmentacaoClienteService;
    private final PrevisaoFinanceiraService previsaoFinanceiraService;
    private final AvaliacaoFinanceiraService avaliacaoFinanceiraService;
    private final IdentificacaoOportunidadeService identificacaoOportunidadeService;

    public ProcessamentoEstrategicoService(
            ProcessamentoService processamentoService,
            ClienteService clienteService,
            TransacaoRepository transacaoRepository,
            AvaliacaoFraudeService avaliacaoFraudeService,
            SegmentacaoClienteService segmentacaoClienteService,
            PrevisaoFinanceiraService previsaoFinanceiraService,
            AvaliacaoFinanceiraService avaliacaoFinanceiraService,
            IdentificacaoOportunidadeService identificacaoOportunidadeService
    ) {
        this.processamentoService = processamentoService;
        this.clienteService = clienteService;
        this.transacaoRepository = transacaoRepository;
        this.avaliacaoFraudeService = avaliacaoFraudeService;
        this.segmentacaoClienteService = segmentacaoClienteService;
        this.previsaoFinanceiraService = previsaoFinanceiraService;
        this.avaliacaoFinanceiraService = avaliacaoFinanceiraService;
        this.identificacaoOportunidadeService = identificacaoOportunidadeService;
    }

    public ProcessamentoEstrategicoResponse processar(
            ProcessamentoEstrategicoRequest request
    ) {
        validar(request);

        LocalDate referencia = request.dataReferencia();

        int periodoFinanceiro = ParametrosKriterion.PERIODO_FINANCEIRO;
        int periodoHistorico = ParametrosKriterion.PERIODO_INSTABILIDADE;

        int indicadoresAtualizados = 0;

        // Histórico completo
        indicadoresAtualizados += calcularIndicadores(request, referencia, 0);

        // Janela financeira atual
        indicadoresAtualizados += calcularIndicadores(request, referencia, periodoFinanceiro);

        // Janela financeira anterior
        indicadoresAtualizados += calcularIndicadores(
                request, referencia.minusDays(periodoFinanceiro), periodoFinanceiro
        );

        // Janela de instabilidade
        indicadoresAtualizados += calcularIndicadores(request, referencia, periodoHistorico);

        List<Transacao> transacoes = transacaoRepository
                .findByInstituicaoOrigemAndDataHoraGreaterThanEqualAndDataHoraLessThan(
                        InstituicaoFinanceira.PAGBANK,
                        referencia.minusDays(periodoFinanceiro - 1).atStartOfDay(),
                        referencia.plusDays(1).atStartOfDay());

        List<Long> transacaoIds = transacoes.stream()
                .map(Transacao::getId)
                .toList();

        int tamanhoLote = 100;

        for (int i = 0; i < transacaoIds.size(); i += tamanhoLote) {
            avaliacaoFraudeService.processarLote(
                    transacaoIds.subList(i, Math.min(i + tamanhoLote, transacaoIds.size()))
            );
        }

        List<Cliente> clientes = clienteService.listarEntidades();

        for (int i = 0; i < clientes.size(); i += tamanhoLote) {
            List<Cliente> lote = clientes.subList(
                    i, Math.min(i + tamanhoLote, clientes.size()));

            segmentacaoClienteService.processarLote(
                    lote, referencia, periodoHistorico, OrigemDados.PAGBANK);

            previsaoFinanceiraService.processarLote(
                    lote, referencia, periodoFinanceiro, OrigemDados.PAGBANK);
        }

        int oportunidadesProcessadas = 0;

        for (Cliente cliente : clientes) {
            Long clienteId = cliente.getId();

            avaliacaoFinanceiraService.processar(clienteId, referencia);

            oportunidadesProcessadas += identificacaoOportunidadeService
                    .processar(clienteId, referencia)
                    .size();
        }

        return new ProcessamentoEstrategicoResponse(
                referencia,
                clientes.size(),
                indicadoresAtualizados,
                transacoes.size(),
                clientes.size(),
                clientes.size(),
                clientes.size(),
                oportunidadesProcessadas
        );
    }

    private int calcularIndicadores(
            ProcessamentoEstrategicoRequest request,
            LocalDate referencia,
            int periodo
    ) {
        return processamentoService.processar(
                new ProcessamentoRequest(
                        referencia,
                        periodo,
                        request.inicioHistoricoDisponivel(),
                        request.fimHistoricoDisponivel()
                )
        ).indicadoresAtualizados();
    }

    private void validar(ProcessamentoEstrategicoRequest request) {
        if (request == null
                || request.dataReferencia() == null
                || request.inicioHistoricoDisponivel() == null
                || request.fimHistoricoDisponivel() == null) {
            throw new RequisicaoInvalidaException("As datas do processamento são obrigatórias.");
        }

        if (request.inicioHistoricoDisponivel()
                .isAfter(request.fimHistoricoDisponivel())
                || request.dataReferencia()
                .isAfter(request.fimHistoricoDisponivel())
                || request.dataReferencia()
                .isBefore(request.inicioHistoricoDisponivel())) {
            throw new RequisicaoInvalidaException("Período de processamento inválido.");
        }
    }
}