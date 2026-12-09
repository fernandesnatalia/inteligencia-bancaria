//package br.com.inteligencia.config;
//
//import jakarta.servlet.FilterChain;
//import jakarta.servlet.ServletException;
//import jakarta.servlet.http.HttpServletRequest;
//import jakarta.servlet.http.HttpServletResponse;
//import br.com.inteligencia.model.RegistroAuditoria;
//import br.com.inteligencia.repository.RegistroAuditoriaRepository;
//import org.slf4j.Logger;
//import org.slf4j.LoggerFactory;
//import org.springframework.http.HttpMethod;
//import org.springframework.security.core.Authentication;
//import org.springframework.security.authentication.AnonymousAuthenticationToken;
//import org.springframework.security.core.context.SecurityContextHolder;
//import org.springframework.web.filter.OncePerRequestFilter;
//
//import java.io.IOException;
//import java.time.LocalDateTime;
//import java.util.Set;
//
//public class AuditoriaFilter extends OncePerRequestFilter {
//
//    private static final Logger log = LoggerFactory.getLogger(AuditoriaFilter.class);
//    private static final Set<String> OPERACOES_RELEVANTES = Set.of(
//            HttpMethod.POST.name(), HttpMethod.PUT.name(), HttpMethod.PATCH.name(),
//            HttpMethod.DELETE.name()
//    );
//
//    private final RegistroAuditoriaRepository registroAuditoriaRepository;
//
//    public AuditoriaFilter(RegistroAuditoriaRepository registroAuditoriaRepository) {
//        this.registroAuditoriaRepository = registroAuditoriaRepository;
//    }
//
//    @Override
//    protected void doFilterInternal(
//            HttpServletRequest request,
//            HttpServletResponse response,
//            FilterChain filterChain
//    ) throws ServletException, IOException {
//        try {
//            filterChain.doFilter(request, response);
//        } finally {
//            Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
//            if (response.getStatus() < 400
//                    && OPERACOES_RELEVANTES.contains(request.getMethod())
//                    && autenticacao != null && autenticacao.isAuthenticated()
//                    && !(autenticacao instanceof AnonymousAuthenticationToken)) {
//                log.atInfo()
//                        .addKeyValue("usuario", autenticacao.getName())
//                        .addKeyValue("operacao", request.getMethod())
//                        .addKeyValue("recurso", request.getRequestURI())
//                        .addKeyValue("status", response.getStatus())
//                        .log("Auditoria de operação");
//                registroAuditoriaRepository.save(new RegistroAuditoria(
//                        autenticacao.getName(), request.getMethod(), request.getRequestURI(),
//                        response.getStatus(), LocalDateTime.now()));
//            }
//        }
//    }
//}