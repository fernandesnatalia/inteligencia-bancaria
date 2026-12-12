package br.com.inteligencia.config;

import br.com.inteligencia.model.PerfilAcesso;
import br.com.inteligencia.repository.RegistroAuditoriaRepository;
import br.com.inteligencia.service.JwtService;
import br.com.inteligencia.service.UsuarioDetailsService;
import jakarta.servlet.DispatcherType;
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
import java.util.Map;

@Configuration
@ConditionalOnProperty(name = "app.security.enabled", havingValue = "true", matchIfMissing = true)
public class SecurityConfig {

    @Bean
    JwtAuthenticationFilter jwtAuthenticationFilter(
            JwtService jwtService,
            UsuarioDetailsService usuarioDetailsService
    ) {
        return new JwtAuthenticationFilter(jwtService, usuarioDetailsService);
    }

    @Bean
    AuditoriaFilter auditoriaFilter(RegistroAuditoriaRepository repository) {
        return new AuditoriaFilter(repository);
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration
    ) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtFilter,
            AuditoriaFilter auditoriaFilter,
            ObjectMapper objectMapper
    ) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, exception) -> {
                            response.setStatus(HttpStatus.UNAUTHORIZED.value());
                            response.setContentType("application/json");
                            objectMapper.writeValue(response.getOutputStream(),
                                    Map.of("message", "Autenticação necessária ou token inválido."));
                        })
                        .accessDeniedHandler((request, response, exception) -> {
                            response.setStatus(HttpStatus.FORBIDDEN.value());
                            response.setContentType("application/json");
                            objectMapper.writeValue(response.getOutputStream(),
                                    Map.of("message", "Seu perfil não pode acessar este recurso."));
                        }))
                .authorizeHttpRequests(authorize -> authorize
                        .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/actuator/health").permitAll()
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
                        .requestMatchers(HttpMethod.PATCH,
                                "/api/clientes/*/consentimento")
                        .hasAuthority(PerfilAcesso.ADMINISTRADOR.autoridade())
                        .requestMatchers(HttpMethod.POST, "/api/chat")
                        .hasAnyAuthority(autoridadesDeConsulta())
                        .anyRequest().denyAll())
                .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterAfter(auditoriaFilter, JwtAuthenticationFilter.class);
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
        return java.util.Arrays.stream(perfis)
                .map(PerfilAcesso::autoridade)
                .toArray(String[]::new);
    }
}
