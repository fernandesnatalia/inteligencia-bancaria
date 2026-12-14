package br.com.inteligencia.config;

import br.com.inteligencia.model.PerfilAcesso;
import br.com.inteligencia.repository.RegistroAuditoriaRepository;
import br.com.inteligencia.service.JwtService;
import br.com.inteligencia.service.ServicoDetalhesUsuario;
import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

@Configuration
@ConditionalOnProperty(name = "app.security.enabled", havingValue = "true", matchIfMissing = true)
public class ConfiguracaoSeguranca {

    @Value("${app.demo-mode:false}")
    private boolean modoDemonstracao;

    @Bean
    CorsConfigurationSource configuracaoCors() {
        CorsConfiguration configuracao = new CorsConfiguration();
        configuracao.setAllowedOrigins((ORIGENS));
        configuracao.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuracao.setAllowedHeaders(List.of("*"));
        configuracao.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource origemConfiguracao = new UrlBasedCorsConfigurationSource();

        origemConfiguracao.registerCorsConfiguration("/**", configuracao);

        return origemConfiguracao;
    }

    @Bean
    FiltroAutenticacaoJwt filtroAutenticacaoJwt(
            JwtService servicoJwt,
            ServicoDetalhesUsuario servicoDetalhesUsuario
    ) {
        return new FiltroAutenticacaoJwt(servicoJwt, servicoDetalhesUsuario);
    }

    @Bean
    FiltroAuditoria filtroAuditoria(RegistroAuditoriaRepository repositorio) {
        return new FiltroAuditoria(repositorio);
    }

    @Bean
    PasswordEncoder codificadorSenha() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    AuthenticationManager gerenciadorAutenticacao(
            AuthenticationConfiguration configuracao
    ) throws Exception {
        return configuracao.getAuthenticationManager();
    }

    @Bean
    SecurityFilterChain cadeiaFiltrosSeguranca(
            HttpSecurity http,
            FiltroAutenticacaoJwt filtroJwt,
            FiltroAuditoria filtroAuditoria,
            ObjectMapper objectMapper
    ) throws Exception {

        http
                .cors(cors -> cors.configurationSource(configuracaoCors()))
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(excecoes -> excecoes.authenticationEntryPoint((requisicao, resposta, excecao) -> {
                            resposta.setStatus(HttpStatus.UNAUTHORIZED.value());
                            resposta.setContentType("application/json");
                            objectMapper.writeValue(resposta.getOutputStream(),
                                    Map.of("message", "Autenticação necessária ou token inválido."));})

                        .accessDeniedHandler((requisicao, resposta, excecao) -> {
                            resposta.setStatus(HttpStatus.FORBIDDEN.value());
                            resposta.setContentType("application/json");

                            String mensagem = "Seu perfil não pode acessar este recurso.";

                            if (modoDemonstracao && operacoesProtegidas.matches(requisicao)) {
                                mensagem = "Esta operação está protegida no ambiente público para preservar a integridade dos dados compartilhados.";
                            }

                            objectMapper.writeValue(resposta.getOutputStream(), Map.of("message", mensagem));
                        }))

                .authorizeHttpRequests(autorizacao -> {

                    if (modoDemonstracao) {
                        autorizacao.requestMatchers(operacoesProtegidas).denyAll();
                    }

                    autorizacao

                        // Recursos públicos
                        .requestMatchers(HttpMethod.GET, "/actuator/health").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Consultas disponíveis a todos os perfis autenticados
                        .requestMatchers(HttpMethod.GET,
                                "/api/clientes",
                                "/api/clientes/*",
                                "/api/clientes/*/contas",
                                "/api/clientes/*/transacoes",
                                "/api/clientes/*/indicadores",
                                "/api/clientes/*/previsao",
                                "/api/carteira/indicadores",
                                "/api/carteira/indicadores/referencia-mais-recente")
                        .hasAnyAuthority(autoridades(
                                PerfilAcesso.ADMINISTRADOR,
                                PerfilAcesso.ANALISTA_DE_RISCOS,
                                PerfilAcesso.ANALISTA_DE_NEGOCIOS,
                                PerfilAcesso.GESTOR_ESTRATEGICO))

                        // Assistente: todos os perfis autenticados
                        .requestMatchers(HttpMethod.POST, "/api/chat")
                        .hasAnyAuthority(autoridades(
                                PerfilAcesso.ADMINISTRADOR,
                                PerfilAcesso.ANALISTA_DE_RISCOS,
                                PerfilAcesso.ANALISTA_DE_NEGOCIOS,
                                PerfilAcesso.GESTOR_ESTRATEGICO))

                        // Operações exclusivas do administrador
                        .requestMatchers(HttpMethod.POST,
                                "/api/importacoes",
                                "/api/processamento",
                                "/api/processamento/estrategico",
                                "/api/clientes/*/previsao")
                        .hasAuthority(PerfilAcesso.ADMINISTRADOR.autoridade())

                        .requestMatchers(HttpMethod.PATCH,
                                "/api/clientes/*/consentimento")
                        .hasAuthority(PerfilAcesso.ADMINISTRADOR.autoridade())

                        // Execução de análises de risco e fraude
                        .requestMatchers(HttpMethod.POST,
                                "/api/transacoes/*/fraude",
                                "/api/clientes/*/risco")
                        .hasAnyAuthority(autoridades(
                                PerfilAcesso.ADMINISTRADOR,
                                PerfilAcesso.ANALISTA_DE_RISCOS))

                        // Execução de segmentação e oportunidades
                        .requestMatchers(HttpMethod.POST,
                                "/api/clientes/*/segmentacao",
                                "/api/clientes/*/oportunidades")
                        .hasAnyAuthority(autoridades(
                                PerfilAcesso.ADMINISTRADOR,
                                PerfilAcesso.ANALISTA_DE_NEGOCIOS))

                        // Dashboard e inteligência estratégica
                        .requestMatchers(HttpMethod.GET,
                                "/api/carteira/analise-financeira",
                                "/api/avaliacoes/clientes")
                        .hasAnyAuthority(autoridades(
                                PerfilAcesso.ADMINISTRADOR,
                                PerfilAcesso.GESTOR_ESTRATEGICO))

                        // Consultas de riscos e fraudes
                        .requestMatchers(HttpMethod.GET,
                                "/api/transacoes/*/fraude",
                                "/api/riscos/transacionais",
                                "/api/clientes/*/risco",
                                "/api/prioridades/preventiva")
                        .hasAnyAuthority(autoridades(
                                PerfilAcesso.ADMINISTRADOR,
                                PerfilAcesso.ANALISTA_DE_RISCOS,
                                PerfilAcesso.GESTOR_ESTRATEGICO))

                        // Consultas de segmentação e oportunidades
                        .requestMatchers(HttpMethod.GET,
                                "/api/clientes/*/segmentacao",
                                "/api/inteligencia-clientes/clientes/*",
                                "/api/inteligencia-clientes/segmentos",
                                "/api/inteligencia-clientes/carteira",
                                "/api/segmentacao/analise-segmentos",
                                "/api/clientes/*/oportunidades",
                                "/api/prioridades/comercial")
                        .hasAnyAuthority(autoridades(
                                PerfilAcesso.ADMINISTRADOR,
                                PerfilAcesso.ANALISTA_DE_NEGOCIOS,
                                PerfilAcesso.GESTOR_ESTRATEGICO))

                        // Bloqueia qualquer rota não autorizada explicitamente
                        .anyRequest().denyAll();})

                .addFilterBefore(filtroJwt, UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(filtroAuditoria, FiltroAutenticacaoJwt.class);
        return http.build();
    }

    private String[] autoridades(PerfilAcesso... perfis) {
        return Arrays.stream(perfis)
                .map(PerfilAcesso::autoridade)
                .toArray(String[]::new);
    }

    private static final List<String> ORIGENS = List.of(
            "https://soreon-inteligencia-bancaria.onrender.com",
            "http://127.0.0.1:5173",
            "http://localhost:5173"
    );

    private final RequestMatcher operacoesProtegidas = new OrRequestMatcher(
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/importacoes"),
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/processamento"),
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/processamento/estrategico"),
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/clientes/*/previsao"),
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/transacoes/*/fraude"),
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/clientes/*/risco"),
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/clientes/*/segmentacao"),
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/clientes/*/oportunidades"),
            PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.PATCH, "/api/clientes/*/consentimento")
    );
}