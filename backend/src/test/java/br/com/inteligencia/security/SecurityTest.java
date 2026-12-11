package br.com.inteligencia.security;

import br.com.inteligencia.model.PerfilAcesso;
import br.com.inteligencia.model.Usuario;
import br.com.inteligencia.repository.UsuarioRepository;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertFalse;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityTest {

    private static final String SENHA = "senha-de-teste-123";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void prepararUsuarios() {
        usuarioRepository.deleteAll();
        for (PerfilAcesso perfil : PerfilAcesso.values()) {
            usuarioRepository.save(new Usuario(perfil.name().toLowerCase(),
                    passwordEncoder.encode(SENHA), perfil));
        }
    }

    @Test
    void loginValidoEmiteTokenBearer() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"administrador\",\"senha\":\"" + SENHA + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.tipoToken").value("Bearer"));
    }

    @Test
    void loginInvalidoRetorna401SemExporDetalhes() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"administrador\",\"senha\":\"errada\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Usuário ou senha inválidos."));
    }

    @Test
    void consultaProtegidaSemTokenRetorna401() throws Exception {
        mockMvc.perform(get("/api/clientes"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenAlteradoRetorna401() throws Exception {
        String token = token(PerfilAcesso.ADMINISTRADOR);

        int inicioAssinatura = token.lastIndexOf('.') + 1;
        char caractereOriginal = token.charAt(inicioAssinatura);
        char caractereAlterado = caractereOriginal == 'A' ? 'B' : 'A';

        String tokenAlterado = token.substring(0, inicioAssinatura)
                + caractereAlterado
                + token.substring(inicioAssinatura + 1);

        mockMvc.perform(get("/api/clientes")
                        .header("Authorization", "Bearer " + tokenAlterado))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenExpiradoRetorna401() throws Exception {
        String segredo = "chave-de-teste-com-mais-de-trinta-e-dois-bytes";
        String tokenExpirado = Jwts.builder()
                .subject("administrador")
                .expiration(Date.from(Instant.now().minusSeconds(60)))
                .signWith(Keys.hmacShaKeyFor(segredo.getBytes(StandardCharsets.UTF_8)))
                .compact();

        mockMvc.perform(get("/api/clientes")
                        .header("Authorization", "Bearer " + tokenExpirado))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @Disabled("Aguardando adequação da matriz RBAC na Etapa 3")
    void todosOsPerfisPodemConsultarClientes() throws Exception {
        for (PerfilAcesso perfil : PerfilAcesso.values()) {
            mockMvc.perform(get("/api/clientes")
                            .header("Authorization", "Bearer " + token(perfil)))
                    .andExpect(status().isOk());
        }
    }

    @Test
    @Disabled("Aguardando adequação da matriz RBAC na Etapa 3")
    void consultasDeRiscoRespeitamAMatrizDoCookbook() throws Exception {
        for (PerfilAcesso perfil : PerfilAcesso.values()) {
            int status = mockMvc.perform(get("/api/riscos/transacionais?inicio=2026-11-01&fim=2026-11-30")
                            .header("Authorization", "Bearer " + token(perfil)))
                    .andReturn().getResponse().getStatus();
            boolean autorizado = perfil != PerfilAcesso.ANALISTA_DE_NEGOCIOS;
            if (autorizado) {
                assertEquals(200, status,
                        "Perfil autorizado não conseguiu acessar o recurso: " + perfil);
            } else {
                assertEquals(403, status,
                        "Perfil sem permissão não foi bloqueado: " + perfil);
            }
        }
    }

    @Test
    void endpointSemRegraExplicitaPermaneceBloqueado() throws Exception {
        mockMvc.perform(get("/api/rota-ainda-nao-autorizada")
                        .header("Authorization", "Bearer " + token(PerfilAcesso.ADMINISTRADOR)))
                .andExpect(status().isForbidden());
    }

    @Test
    @Disabled("Aguardando adequação da matriz RBAC na Etapa 3")
    void somenteAdministradorPodeAcionarProcessamento() throws Exception {
        String corpo = """
                {"dataReferencia":"2026-12-08","periodoDias":30,
                 "inicioHistoricoDisponivel":"2026-01-01","fimHistoricoDisponivel":"2026-12-08"}
                """;

        mockMvc.perform(post("/api/processamento")
                        .header("Authorization", "Bearer " + token(PerfilAcesso.ANALISTA_DE_RISCOS))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/processamento")
                        .header("Authorization", "Bearer " + token(PerfilAcesso.ADMINISTRADOR))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isOk());
    }

    @Test
    @Disabled("Aguardando adequação da matriz RBAC na Etapa 3")
    void somenteAdministradorPodeAlterarConsentimento() throws Exception {
        String caminho = "/api/clientes/999999/consentimento";
        String corpo = "{\"openFinance\":true}";

        mockMvc.perform(patch(caminho)
                        .header("Authorization", "Bearer " + token(PerfilAcesso.ANALISTA_DE_NEGOCIOS))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isForbidden());

        // O 404 confirma que o administrador passou pela regra de autorização.
        mockMvc.perform(patch(caminho)
                        .header("Authorization", "Bearer " + token(PerfilAcesso.ADMINISTRADOR))
                        .contentType(MediaType.APPLICATION_JSON).content(corpo))
                .andExpect(status().isNotFound());
    }

    @Test
    void loginSemUsuarioRetorna400() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"senha\":\"" + SENHA + "\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void loginSemSenhaRetorna400() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"administrador\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void usuarioInexistenteRetorna401SemExporDetalhes() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"usuario-inexistente\",\"senha\":\"" + SENHA + "\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Usuário ou senha inválidos."));
    }

    @Test
    void tokenMalformadoRetorna401() throws Exception {
        mockMvc.perform(get("/api/clientes")
                        .header("Authorization", "Bearer token-invalido"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void administradorComTokenValidoPodeConsultarClientes() throws Exception {
        mockMvc.perform(get("/api/clientes")
                        .header("Authorization", "Bearer " + token(PerfilAcesso.ADMINISTRADOR)))
                .andExpect(status().isOk());
    }

    @Test
    void senhaPersistidaDeveEstarProtegidaComBCrypt() {
        Usuario usuario = usuarioRepository.findByUsuario("administrador")
                .orElseThrow();

        assertNotEquals(SENHA, usuario.getPassword());
        assertTrue(passwordEncoder.matches(SENHA, usuario.getPassword()));
        assertFalse(passwordEncoder.matches("senha-incorreta", usuario.getPassword()));
    }

    @Test
    void segmentacaoRespeitaAMatrizDoCookbook() throws Exception {
        for (PerfilAcesso perfil : PerfilAcesso.values()) {
            mockMvc.perform(get("/api/customer-intelligence/segmentos")
                            .header("Authorization", "Bearer " + token(perfil)))
                    .andExpect(status().is(perfil == PerfilAcesso.ANALISTA_DE_RISCOS ? 403 : 200));
        }
    }

    @Test
    void dashboardRespeitaAMatrizDoCookbook() throws Exception {
        for (PerfilAcesso perfil : PerfilAcesso.values()) {
            boolean autorizado = perfil == PerfilAcesso.ADMINISTRADOR
                    || perfil == PerfilAcesso.GESTOR_ESTRATEGICO;

            mockMvc.perform(get("/api/avaliacoes/clientes?dataReferencia=2026-11-30")
                            .header("Authorization", "Bearer " + token(perfil)))
                    .andExpect(status().is(autorizado ? 200 : 403));
        }
    }

    @Test
    void somenteAdministradorPodeImportarDados() throws Exception {
        for (PerfilAcesso perfil : PerfilAcesso.values()) {
            if (perfil != PerfilAcesso.ADMINISTRADOR) {
                mockMvc.perform(post("/api/importacoes")
                                .header("Authorization", "Bearer " + token(perfil)))
                        .andExpect(status().isForbidden());
            }
        }
    }

    @Test
    void chatSemAutenticacaoRetorna401() throws Exception {
        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                            {
                              "conversaId": "teste-rbac",
                              "mensagem": "Analise a carteira."
                            }
                            """))
                .andExpect(status().isUnauthorized());
    }

    private String token(PerfilAcesso perfil) throws Exception {
        var resultado = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"usuario\":\"" + perfil.name().toLowerCase()
                                + "\",\"senha\":\"" + SENHA + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readTree(resultado.getResponse().getContentAsString())
                .get("token").asText();
    }
}