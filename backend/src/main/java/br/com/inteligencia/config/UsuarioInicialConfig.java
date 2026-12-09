//package br.com.inteligencia.config;
//
//import br.com.inteligencia.model.PerfilAcesso;
//import br.com.inteligencia.model.Usuario;
//import br.com.inteligencia.repository.UsuarioRepository;
//import org.springframework.beans.factory.annotation.Value;
//import org.springframework.boot.CommandLineRunner;
//import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
//import org.springframework.context.annotation.Bean;
//import org.springframework.context.annotation.Configuration;
//import org.springframework.security.crypto.password.PasswordEncoder;
//import org.springframework.util.StringUtils;
//
//@Configuration
//@ConditionalOnProperty(name = "app.security.enabled", havingValue = "true", matchIfMissing = true)
//public class UsuarioInicialConfig {
//
//    @Bean
//    CommandLineRunner criarAdministradorInicial(
//            UsuarioRepository usuarioRepository,
//            PasswordEncoder passwordEncoder,
//            @Value("${app.security.admin.username:}") String usuario,
//            @Value("${app.security.admin.password:}") String senha
//    ) {
//        return args -> {
//            if (!StringUtils.hasText(usuario) && !StringUtils.hasText(senha)) {
//                return;
//            }
//            if (!StringUtils.hasText(usuario) || !StringUtils.hasText(senha)) {
//                throw new IllegalStateException(
//                        "Configure ADMIN_USERNAME e ADMIN_PASSWORD juntos para criar o administrador inicial."
//                );
//            }
//            if (!usuarioRepository.existsByUsuario(usuario)) {
//                usuarioRepository.save(new Usuario(usuario,
//                        passwordEncoder.encode(senha), PerfilAcesso.ADMINISTRADOR));
//            }
//        };
//    }
//}
//