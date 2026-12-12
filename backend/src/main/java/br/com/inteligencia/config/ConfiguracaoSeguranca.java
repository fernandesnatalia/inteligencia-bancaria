package br.com.inteligencia.config;

import br.com.inteligencia.model.PerfilAcesso;
import br.com.inteligencia.repository.RegistroAuditoriaRepository;
import br.com.inteligencia.service.JwtService;
import br.com.inteligencia.service.ServicoDetalhesUsuario;
import tools.jackson.databind.ObjectMapper;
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

    private static final String ORIGEM_FRONTEND = "https://soreon-frontend.onrender.com";

    @Bean
    CorsConfigurationSource configuracaoCors() {
        CorsConfiguration configuracao = new CorsConfiguration();
        configuracao.setAllowedOrigins(List.of(ORIGEM_FRONTEND));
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
                .sessionManagement(sessao -> sessao
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(excecoes -> excecoes
                        .authenticationEntryPoint((requisicao, resposta, excecao) -> {
                            resposta.setStatus(HttpStatus.UNAUTHORIZED.value());
                            resposta.setContentType("application/json");
                            objectMapper.writeValue(resposta.getOutputStream(),
                                    Map.of("message", "Autenticação necessária ou token inválido."));
                        })
                        .accessDeniedHandler((requisicao, resposta, excecao) -> {
                            resposta.setStatus(HttpStatus.FORBIDDEN.value());
                            resposta.setContentType("application/json");
                            objectMapper.writeValue(resposta.getOutputStream(), Map.of("message", "Seu perfil não pode acessar este recurso."));
                        }))
                .authorizeHttpRequests(autorizacao -> autorizacao
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/login"
                        ).permitAll()
                        .requestMatchers(HttpMethod.GET, "/actuator/health"
                        ).permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/clientes",
                                "/api/clientes/*",
                                "/api/clientes/*/contas",
                                "/api/clientes/*/transacoes",
                                "/api/clientes/*/indicadores",
                                "/api/clientes/*/previsao")
                        .hasAnyAuthority(autoridadesDeConsulta())
                        .requestMatchers(HttpMethod.GET,
                                "/api/transacoes/*/fraude",
                                "/api/riscos/transacionais",
                                "/api/clientes/*/risco",
                                "/api/prioridades/preventiva")
                        .hasAnyAuthority(autoridades(
                                PerfilAcesso.ADMINISTRADOR,
                                PerfilAcesso.ANALISTA_DE_RISCOS,
                                PerfilAcesso.GESTOR_ESTRATEGICO))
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
                        .requestMatchers(HttpMethod.GET,
                                "/api/carteira/indicadores",
                                "/api/carteira/analise-financeira",
                                "/api/avaliacoes/clientes")
                        .hasAnyAuthority(autoridades(
                                PerfilAcesso.ADMINISTRADOR,
                                PerfilAcesso.GESTOR_ESTRATEGICO))
                        .requestMatchers(HttpMethod.POST,
                                "/api/importacoes",
                                "/api/processamento",
                                "/api/processamento/estrategico",
                                "/api/transacoes/*/fraude",
                                "/api/clientes/*/risco",
                                "/api/clientes/*/segmentacao",
                                "/api/clientes/*/previsao",
                                "/api/clientes/*/oportunidades")
                        .hasAuthority(PerfilAcesso.ADMINISTRADOR.autoridade())
                        .requestMatchers(HttpMethod.PATCH, "/api/clientes/*/consentimento")
                        .hasAuthority(PerfilAcesso.ADMINISTRADOR.autoridade())
                        .requestMatchers(HttpMethod.POST, "/api/chat")
                        .hasAnyAuthority(autoridadesDeConsulta())
                        .anyRequest().denyAll())
                .addFilterBefore(filtroJwt, UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(filtroAuditoria, FiltroAutenticacaoJwt.class);
        return http.build();
    }

    private String[] autoridadesDeConsulta() {
        return autoridades(
                PerfilAcesso.ADMINISTRADOR,
                PerfilAcesso.ANALISTA_DE_RISCOS,
                PerfilAcesso.ANALISTA_DE_NEGOCIOS,
                PerfilAcesso.GESTOR_ESTRATEGICO);
    }

    private String[] autoridades(PerfilAcesso... perfis) {
        return Arrays.stream(perfis)
                .map(PerfilAcesso::autoridade)
                .toArray(String[]::new);
    }
}