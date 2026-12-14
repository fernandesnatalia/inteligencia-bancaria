
package br.com.inteligencia.config;

import br.com.inteligencia.model.PerfilAcesso;
import br.com.inteligencia.model.Usuario;
import br.com.inteligencia.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.StringUtils;

@Configuration
@ConditionalOnProperty(
        name = "app.security.enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class ConfiguracaoUsuarioInicial {

    private static final Logger log =
            LoggerFactory.getLogger(ConfiguracaoUsuarioInicial.class);

    @Bean
    CommandLineRunner criarUsuariosIniciais(
            UsuarioRepository repository,
            PasswordEncoder passwordEncoder,

            @Value("${app.security.admin.username:}") String adminUsuario,
            @Value("${app.security.admin.password:}") String adminSenha,

            @Value("${app.security.risk.username:}") String riskUsuario,
            @Value("${app.security.risk.password:}") String riskSenha,

            @Value("${app.security.business.username:}") String businessUsuario,
            @Value("${app.security.business.password:}") String businessSenha,

            @Value("${app.security.manager.username:}") String managerUsuario,
            @Value("${app.security.manager.password:}") String managerSenha
    ) {
        return args -> {
            criarUsuario(repository, passwordEncoder, adminUsuario,
                    adminSenha, PerfilAcesso.ADMINISTRADOR);

            criarUsuario(repository, passwordEncoder, riskUsuario,
                    riskSenha, PerfilAcesso.ANALISTA_DE_RISCOS);

            criarUsuario(repository, passwordEncoder, businessUsuario,
                    businessSenha, PerfilAcesso.ANALISTA_DE_NEGOCIOS);

            criarUsuario(repository, passwordEncoder, managerUsuario,
                    managerSenha, PerfilAcesso.GESTOR_ESTRATEGICO);
        };
    }

    private void criarUsuario(
            UsuarioRepository repository,
            PasswordEncoder passwordEncoder,
            String usuario,
            String senha,
            PerfilAcesso perfil
    ) {
        if (!StringUtils.hasText(usuario) && !StringUtils.hasText(senha)) {
            log.warn("Usuário do perfil {} não configurado.", perfil);
            return;
        }

        if (!StringUtils.hasText(usuario) || !StringUtils.hasText(senha)) {
            throw new IllegalStateException(
                    "Configure usuário e senha juntos para o perfil " + perfil
            );
        }

        if (repository.existsByUsuario(usuario)) {
            log.info("Usuário {} já existe. Nenhuma alteração realizada.", usuario);
            return;
        }

        repository.save(new Usuario(
                usuario,
                passwordEncoder.encode(senha),
                perfil
        ));

        log.info("Usuário {} criado com perfil {}.", usuario, perfil);
    }
}