package br.com.inteligencia.service;

import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.dto.PriorizacaoResponse;
import br.com.inteligencia.dto.ClienteEstrategicoResponse;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Supplier;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ContextoFinanceiroService {

    private final IndicadorFinanceiroService indicadores;
    private final RiscoTransacionalService fraudes;
    private final AvaliacaoFinanceiraService riscos;
    private final CustomerIntelligenceService segmentacao;
    private final PrevisaoFinanceiraService previsoes;
    private final IdentificacaoOportunidadeService oportunidades;
    private final PriorizacaoEstrategicaService prioridades;
    private final ConsultaEstrategicaService avaliacoes;

    public ContextoFinanceiroService(
            IndicadorFinanceiroService indicadores,
            RiscoTransacionalService fraudes,
            AvaliacaoFinanceiraService riscos,
            CustomerIntelligenceService segmentacao,
            PrevisaoFinanceiraService previsoes,
            IdentificacaoOportunidadeService oportunidades,
            PriorizacaoEstrategicaService prioridades,
            ConsultaEstrategicaService avaliacoes
    ) {
        this.indicadores = indicadores;
        this.fraudes = fraudes;
        this.riscos = riscos;
        this.segmentacao = segmentacao;
        this.previsoes = previsoes;
        this.oportunidades = oportunidades;
        this.prioridades = prioridades;
        this.avaliacoes = avaliacoes;
    }

    @Tool(description = "Consulta os resultados financeiros e estratégicos persistidos de um cliente.")
    public Map<String, Object> consultarContextoCliente(
            @ToolParam(description = "Identificador do cliente") Long clienteId,
            @ToolParam(description = "Data de referência no formato yyyy-MM-dd") String dataReferencia
    ) {
        return consultar(clienteId, LocalDate.parse(dataReferencia));
    }

    @Tool(description = "Consulta os resultados financeiros e estratégicos consolidados da carteira.")
    public Map<String, Object> consultarContextoCarteira(
            @ToolParam(description = "Data de referência no formato yyyy-MM-dd") String dataReferencia
    ) {
        return consultar(null, LocalDate.parse(dataReferencia));
    }

    public Map<String, Object> consultar(Long clienteId, LocalDate referencia) {
        Map<String, Object> contexto = new LinkedHashMap<>();

        if (referencia == null) {
            contexto.put("situacao", "Nenhum contexto financeiro selecionado.");
            return contexto;
        }

        contexto.put("dataReferencia", referencia);
        contexto.put("origemDadosPrincipal", OrigemDados.PAGBANK);

        if (clienteId != null) {
            contexto.put("clienteId", clienteId);

            contexto.put("indicadores", consultar(() ->
                    indicadores.consultar(clienteId, referencia, 30, OrigemDados.PAGBANK)));

            contexto.put("riscoFinanceiro", consultar(() ->
                    riscos.consultar(clienteId, referencia)));

            contexto.put("segmentacao", consultar(() ->
                    segmentacao.consultarCliente(clienteId, referencia)));

            contexto.put("previsao", consultar(() ->
                    previsoes.consultar(clienteId, referencia, 30, OrigemDados.PAGBANK)));

            contexto.put("oportunidades", consultar(() -> oportunidades.consultar(clienteId, referencia)));

            contexto.put("alertasFraude", consultar(() ->
                    fraudes.listarAlertas(referencia.minusDays(29), referencia)
                            .stream()
                            .filter(alerta -> clienteId.equals(alerta.clienteId()))
                            .toList()));

            contexto.put("prioridadePreventiva", consultar(() ->
                    prioridades.consultarPreventiva(referencia)
                            .justificativas().get(clienteId)));

            contexto.put("prioridadeComercial", consultar(() ->
                    prioridades.consultarComercial(referencia)
                            .justificativas().get(clienteId)));

        } else {
            contexto.put("escopo", "Carteira");

            contexto.put("indicadores", consultar(() ->
                    indicadores.consultarCarteira(referencia, 30, OrigemDados.PAGBANK)));

            contexto.put("segmentacao", consultar(() ->
                    segmentacao.consultarCarteira(referencia)));

            contexto.put("avaliacoes", consultar(() -> {
                List<ClienteEstrategicoResponse> carteira =
                        avaliacoes.consultar(referencia, null, null, null);

                Map<String, Object> resumo = new LinkedHashMap<>();

                resumo.put("totalClientesAvaliados", carteira.size());

                resumo.put("distribuicaoRisco", carteira.stream()
                        .collect(Collectors.groupingBy(
                                cliente -> cliente.risco().name(),
                                Collectors.counting())));

                resumo.put("distribuicaoOportunidades", carteira.stream()
                        .flatMap(cliente -> cliente.oportunidades().stream())
                        .collect(Collectors.groupingBy(
                                oportunidade -> oportunidade.name(),
                                Collectors.counting())));

                return resumo;
            }));

            contexto.put("alertasFraude", consultar(() ->
                    fraudes.listarAlertas(referencia.minusDays(29), referencia).size()));

            contexto.put("prioridadePreventiva", consultar(() ->
                    resumirPrioridades(prioridades.consultarPreventiva(referencia))));

            contexto.put("prioridadeComercial", consultar(() ->
                    resumirPrioridades(prioridades.consultarComercial(referencia))));
        }

        contexto.put("caracteristicasSegmentos",
                segmentacao.consultarCaracteristicasSegmentos());

        return contexto;
    }

    private Map<String, Object> resumirPrioridades(PriorizacaoResponse resposta) {
        Map<String, Object> resumo = new LinkedHashMap<>();

        resumo.put("totalDeterminados", resposta.determinados().size());
        resumo.put("totalIndeterminados", resposta.indeterminados().size());

        resumo.put("distribuicaoPrioridades", resposta.determinados()
                .stream()
                .collect(Collectors.groupingBy(
                        item -> item.prioridade().name(),
                        Collectors.counting())));

        return resumo;
    }

    private Object consultar(Supplier<?> consulta) {
        try {
            Object resultado = consulta.get();
            return resultado == null ? "Informação indisponível." : resultado;
        } catch (NaoEncontradoException e) {
            return "Informação indisponível.";
        }
    }
}