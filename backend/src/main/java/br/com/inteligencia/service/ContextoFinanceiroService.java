package br.com.inteligencia.service;

import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.model.PerfilAcesso;
import br.com.inteligencia.model.Usuario;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.repository.ClienteRepository;
import br.com.inteligencia.dto.PriorizacaoResponse;
import br.com.inteligencia.dto.ClienteEstrategicoResponse;
import br.com.inteligencia.dto.CarteiraSegmentacaoResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.ai.tool.annotation.Tool;
import org.springframework.ai.tool.annotation.ToolParam;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.time.LocalDate;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Supplier;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
public class ContextoFinanceiroService {

    private static final Logger logger = LoggerFactory.getLogger(ContextoFinanceiroService.class);
    private final IndicadorFinanceiroService indicadores;
    private final RiscoTransacionalService fraudes;
    private final AvaliacaoFinanceiraService riscos;
    private final InteligenciaClienteService segmentacao;
    private final PrevisaoFinanceiraService previsoes;
    private final IdentificacaoOportunidadeService oportunidades;
    private final PriorizacaoEstrategicaService prioridades;
    private final ConsultaEstrategicaService avaliacoes;
    private final ClienteRepository clienteRepository;

    public ContextoFinanceiroService(
            IndicadorFinanceiroService indicadores,
            RiscoTransacionalService fraudes,
            AvaliacaoFinanceiraService riscos,
            InteligenciaClienteService segmentacao,
            PrevisaoFinanceiraService previsoes,
            IdentificacaoOportunidadeService oportunidades,
            PriorizacaoEstrategicaService prioridades,
            ConsultaEstrategicaService avaliacoes, ClienteRepository clienteRepository
    ) {
        this.indicadores = indicadores;
        this.fraudes = fraudes;
        this.riscos = riscos;
        this.segmentacao = segmentacao;
        this.previsoes = previsoes;
        this.oportunidades = oportunidades;
        this.prioridades = prioridades;
        this.avaliacoes = avaliacoes;
        this.clienteRepository = clienteRepository;
    }

    @Tool(description = "Consulta os resultados financeiros e estratégicos persistidos de um cliente.")
    public Map<String, Object> consultarContextoCliente(
            @ToolParam(description = "Identificador público do cliente no formato CLI-00001001")
            String identificadorCliente,
            @ToolParam(description = "Data de referência no formato yyyy-MM-dd")
            String dataReferencia
    ) {
        Long idCliente = Long.valueOf(identificadorCliente.replace("CLI-", ""));

        var cliente = clienteRepository.findByIdCliente(idCliente).orElseThrow(() -> new NaoEncontradoException("Cliente não encontrado."));

        return consultar(cliente.getId(), LocalDate.parse(dataReferencia));
    }

    @Tool(description = "Consulta os resultados financeiros e estratégicos consolidados da carteira.")
    public Map<String, Object> consultarContextoCarteira(
            @ToolParam(description = "Data de referência no formato yyyy-MM-dd") String dataReferencia
    ) {
        logger.info("Tool Calling: consultarContextoCarteira iniciada.");

        Map<String, Object> contexto = consultar(null, LocalDate.parse(dataReferencia));

        logger.info("Tool Calling: consultarContextoCarteira concluída.");

        return contexto;
    }

    public Map<String, Object> consultar(Long clienteId, LocalDate referencia) {
        Map<String, Object> contexto = new LinkedHashMap<>();

        PerfilAcesso perfil = perfilAtual();

        boolean acessoIntegral = perfil == PerfilAcesso.ADMINISTRADOR || perfil == PerfilAcesso.GESTOR_ESTRATEGICO;

        boolean acessoRiscos = acessoIntegral || perfil == PerfilAcesso.ANALISTA_DE_RISCOS;

        boolean acessoNegocios = acessoIntegral || perfil == PerfilAcesso.ANALISTA_DE_NEGOCIOS;

        if (referencia == null) {
            contexto.put("situacao", "Nenhum contexto financeiro selecionado.");
            return contexto;
        }

        contexto.put("dataReferencia", referencia);
        contexto.put("origemDadosPrincipal", OrigemDados.PAGBANK);
        contexto.put("origemResultadosAnaliticos", Map.of(
                "indicadores", "Logismos - indicadores calculados",
                "segmentacao", "Sagacitas - Machine Learning",
                "previsao", "Sagacitas - Machine Learning",
                "alertasFraude", "Sagacitas - transações suspeitas",
                "riscoFinanceiro", "Iudicium - regras de negócio",
                "oportunidades", "Iudicium - regras de negócio",
                "prioridadePreventiva", "Iudicium - regras de negócio",
                "prioridadeComercial", "Iudicium - regras de negócio"
        ));

        contexto.put("definicoesIndicadores", Map.of(
                "resultadoFinanceiro",
                "Entradas menos saídas no período.",

                "comprometimentoEntradas",
                "Saídas divididas pelas entradas, multiplicadas por 100.",

                "comprometimentoParcelas",
                "Total de pagamentos de parcelas dividido pelas entradas, multiplicado por 100.",

                "capacidadePoupanca",
                "Resultado financeiro dividido pelas entradas, multiplicado por 100.",

                "coeficienteVariacaoRecebimentos",
                "Desvio padrão amostral dos recebimentos mensais dividido pela média mensal, multiplicado por 100.",

                "resultadoFinanceiroPrevisto",
                "Estimativa do resultado financeiro futuro, não do saldo bancário.",

                "saldoConsolidado",
                "Saldo consolidado, distinto do resultado financeiro e do saldo médio."
        ));

        if (clienteId != null) {
            var cliente = clienteRepository.findById(clienteId).orElseThrow(() -> new NaoEncontradoException("Cliente não encontrado."));

            contexto.put("identificadorCliente", String.format("CLI-%08d", cliente.getIdCliente()));

            contexto.put("indicadores", consultar(() -> indicadores.consultar(clienteId, referencia, 30, OrigemDados.PAGBANK)));

            if (acessoRiscos) {
                contexto.put("riscoFinanceiro", consultar(() -> riscos.consultar(clienteId, referencia)));
            }

            if (acessoNegocios) {
                contexto.put("segmentacao", consultar(() -> segmentacao.consultarCliente(clienteId, referencia)));

                contexto.put("oportunidades", consultar(() -> oportunidades.consultar(clienteId, referencia)));
            }

            contexto.put("previsao", consultar(() -> previsoes.consultar(clienteId, referencia, 30, OrigemDados.PAGBANK)));

            if (acessoRiscos) {
                contexto.put("alertasFraude", consultar(() -> {
                    var alertas = fraudes.listarAlertas(referencia.minusDays(29), referencia)
                            .stream()
                            .filter(alerta -> clienteId.equals(alerta.clienteId()))
                            .toList();

                    Map<String, Object> resumo = new LinkedHashMap<>();

                    resumo.put("quantidadeAlertasRecuperados", alertas.size());
                    resumo.put("alertas", alertas);
                    resumo.put("coberturaProcessamento", "Não verificada nesta consulta.");

                    if (alertas.isEmpty()) {
                        resumo.put("situacao", "Nenhum alerta recuperado. Não comprova ausência de transações suspeitas.");
                    }

                    return resumo;
                }));

                contexto.put("prioridadePreventiva", consultar(() ->
                        resumirPrioridadeCliente(prioridades.consultarPreventiva(referencia), clienteId)));
            }

            if (acessoNegocios) {
                contexto.put("prioridadeComercial", consultar(() ->
                        resumirPrioridadeCliente(prioridades.consultarComercial(referencia), clienteId)));
            }

        } else {
            contexto.put("escopo", "Carteira");

            if (acessoIntegral) {
                contexto.put("indicadores", consultar(() -> indicadores.consultarCarteira(referencia, 30, OrigemDados.PAGBANK)));
            }

            if (acessoNegocios) {
                contexto.put("segmentacao", consultar(() -> resumirSegmentacao(segmentacao.consultarCarteira(referencia))));
            }

            if (acessoIntegral) {
                contexto.put("avaliacoes", consultar(() -> {
                    List<ClienteEstrategicoResponse> carteira = avaliacoes.consultar(referencia, null, null, null);

                    Map<String, Object> resumo = new LinkedHashMap<>();

                    long totalClientesAvaliados = carteira.size();

                    Map<String, Long> quantidadeClientesPorNivelRisco = carteira.stream()
                            .collect(Collectors.groupingBy(
                                    cliente -> cliente.risco().name(),
                                    Collectors.counting()));

                    Map<String, Long> quantidadeOcorrenciasPorOportunidade = carteira.stream()
                            .flatMap(cliente -> cliente.oportunidades().stream())
                            .collect(Collectors.groupingBy(
                                    oportunidade -> oportunidade.name(),
                                    Collectors.counting()));

                    resumo.put("totalClientesAvaliados", totalClientesAvaliados);

                    resumo.put("quantidadeClientesPorNivelRisco", quantidadeClientesPorNivelRisco);

                    resumo.put("percentualClientesPorNivelRiscoSobreTotalAvaliado",
                            calcularDistribuicaoPercentual(quantidadeClientesPorNivelRisco, totalClientesAvaliados));

                    resumo.put("quantidadeOcorrenciasPorOportunidade", quantidadeOcorrenciasPorOportunidade);

                    resumo.put("interpretacaoOportunidades",
                            "As contagens representam ocorrências de oportunidades, não clientes únicos.");

                    resumo.put("interpretacaoDistribuicoes",
                            "As distribuições são independentes e não representam cruzamentos entre categorias.");

                    return resumo;
                }));
            }

            if (acessoRiscos) {
                contexto.put("alertasFraude", consultar(() -> {
                    var alertas = fraudes.listarAlertas(referencia.minusDays(29), referencia);

                    Map<String, Object> resumo = new LinkedHashMap<>();

                    resumo.put("quantidadeAlertasRecuperados", alertas.size());
                    resumo.put("coberturaProcessamento", "Não verificada nesta consulta.");

                    if (alertas.isEmpty()) {
                        resumo.put("situacao", "Nenhum alerta recuperado. Não comprova ausência de transações suspeitas.");
                    }

                    return resumo;
                }));

                contexto.put("prioridadePreventiva", consultar(() -> resumirPrioridades(prioridades.consultarPreventiva(referencia))));
            }

            if (acessoNegocios) {
                contexto.put("prioridadeComercial", consultar(() -> resumirPrioridades(prioridades.consultarComercial(referencia))));
            }
        }

        if (acessoNegocios) {
            contexto.put("caracteristicasSegmentos", segmentacao.consultarCaracteristicasSegmentos());
        }

        return contexto;
    }

    private PerfilAcesso perfilAtual() {
        var autenticacao = SecurityContextHolder.getContext().getAuthentication();

        if (autenticacao == null || !autenticacao.isAuthenticated()
                || !(autenticacao.getPrincipal() instanceof Usuario usuario)
                || usuario.getPerfil() == null) {
            throw new AccessDeniedException("Acesso não autorizado.");
        }

        return usuario.getPerfil();
    }

    private BigDecimal calcularPercentual(long quantidade, long total) {
        if (total == 0) {
            return null;
        }

        return BigDecimal.valueOf(quantidade)
                .multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP);
    }

    private Map<String, BigDecimal> calcularDistribuicaoPercentual(
            Map<String, Long> quantidades,
            long total
    ) {
        Map<String, BigDecimal> percentuais = new LinkedHashMap<>();

        quantidades.forEach((categoria, quantidade) ->
                percentuais.put(categoria, calcularPercentual(quantidade, total)));

        return percentuais;
    }

    private Map<String, Object> resumirPrioridadeCliente(
            PriorizacaoResponse resposta,
            Long clienteId
    ) {
        var item = Stream.concat(
                        resposta.determinados().stream(),
                        resposta.indeterminados().stream())
                .filter(prioridade -> clienteId.equals(prioridade.clienteId()))
                .findFirst()
                .orElseThrow(() -> new NaoEncontradoException("Prioridade do cliente não encontrada."));

        Map<String, Object> resumo = new LinkedHashMap<>();

        resumo.put("dataReferencia", resposta.dataReferencia());
        resumo.put("periodoDias", resposta.periodoDias());
        resumo.put("classificacaoOficial", item.prioridade());
        resumo.put("quantidadeEvidenciasConfirmadas", item.evidenciasConfirmadas());
        resumo.put("justificativas", resposta.justificativas().get(clienteId));

        return resumo;
    }

    private Map<String, Object> resumirSegmentacao(CarteiraSegmentacaoResponse resposta) {
        Map<String, Object> resumo = new LinkedHashMap<>();

        resumo.put("dataReferencia", resposta.dataReferencia());
        resumo.put("periodoDias", resposta.periodoDias());
        resumo.put("origemDados", resposta.origemDados());

        resumo.put("totalClientesProcessados", resposta.totalClientesProcessados());
        resumo.put("clientesSegmentados", resposta.clientesSegmentados());
        resumo.put("clientesSemSegmentacao", resposta.clientesSemSegmentacao());

        resumo.put("quantidadeClientesPorSegmento",
                resposta.distribuicaoSegmentos());

        resumo.put("percentualClientesPorSegmentoSobreTotalProcessado",
                calcularDistribuicaoPercentual(
                        resposta.distribuicaoSegmentos(),
                        resposta.totalClientesProcessados()));

        resumo.put("percentualClientesSemSegmentacaoSobreTotalProcessado",
                calcularPercentual(
                        resposta.clientesSemSegmentacao(),
                        resposta.totalClientesProcessados()));

        return resumo;
    }

    private Map<String, Object> resumirPrioridades(PriorizacaoResponse resposta) {
        Map<String, Object> resumo = new LinkedHashMap<>();

        long totalDeterminados = resposta.determinados().size();
        long totalIndeterminados = resposta.indeterminados().size();
        long totalClientes = totalDeterminados + totalIndeterminados;

        Map<String, Long> quantidadeClientesPorNivelPrioridade =
                resposta.determinados()
                        .stream()
                        .collect(Collectors.groupingBy(
                                item -> item.prioridade().name(),
                                Collectors.counting()));

        resumo.put("totalClientes", totalClientes);
        resumo.put("totalDeterminados", totalDeterminados);
        resumo.put("totalIndeterminados", totalIndeterminados);

        resumo.put("percentualDeterminadosSobreTotal",
                calcularPercentual(totalDeterminados, totalClientes));

        resumo.put("percentualIndeterminadosSobreTotal",
                calcularPercentual(totalIndeterminados, totalClientes));

        resumo.put("quantidadeClientesPorNivelPrioridade",
                quantidadeClientesPorNivelPrioridade);

        resumo.put("percentualPorNivelSobreTotalClientes",
                calcularDistribuicaoPercentual(
                        quantidadeClientesPorNivelPrioridade, totalClientes));

        resumo.put("denominadorPercentuais",
                "Total de clientes avaliados para esta prioridade.");

        resumo.put("interpretacaoIndeterminados",
                "Clientes sem prioridade determinada pelos critérios da aplicação.");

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