package br.com.inteligencia.controller;

import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.exception.TratadorDeErros;
import br.com.inteligencia.model.PerfilAcesso;
import br.com.inteligencia.model.Usuario;
import br.com.inteligencia.service.AssistenteService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.time.LocalDate;
import java.util.List;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ChatControllerTest {

    private final AssistenteService assistenteService =
            mock(AssistenteService.class);

    private final LocalDate referencia = LocalDate.of(2026, 11, 30);

    private MockMvc mockMvc;

    @BeforeEach
    void configurar() {
        autenticar(1L, PerfilAcesso.ADMINISTRADOR);

        mockMvc = MockMvcBuilders
                .standaloneSetup(new ChatController(assistenteService))
                .setCustomArgumentResolvers(new AuthenticationPrincipalArgumentResolver())
                .setControllerAdvice(new TratadorDeErros())
                .build();
    }

    @AfterEach
    void limparAutenticacao() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void retornaRespostaParaRequisicaoValida() throws Exception {
        when(assistenteService.conversar(
                "1:ADMINISTRADOR:conversa-1",
                "Analise a situação financeira.",
                543L,
                referencia)).thenReturn("Resposta da assistente.");

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "conversaId": "conversa-1",
                                  "mensagem": "Analise a situação financeira.",
                                  "clienteId": 543,
                                  "dataReferencia": "2026-11-30"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resposta")
                        .value("Resposta da assistente."));

        verify(assistenteService).conversar(
                "1:ADMINISTRADOR:conversa-1",
                "Analise a situação financeira.",
                543L,
                referencia);
    }

    @Test
    void permiteMensagemSemClienteEDataDeReferencia() throws Exception {
        when(assistenteService.conversar(
                "1:ADMINISTRADOR:conversa-1",
                "Quais são os principais riscos?",
                null,
                null)).thenReturn("Resposta da assistente.");

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "conversaId": "conversa-1",
                                  "mensagem": "Quais são os principais riscos?"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resposta")
                        .value("Resposta da assistente."));

        verify(assistenteService).conversar(
                "1:ADMINISTRADOR:conversa-1",
                "Quais são os principais riscos?",
                null,
                null);
    }

    @Test
    void retornaErroQuandoMensagemForVazia() throws Exception {
        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "conversaId": "conversa-1",
                                  "mensagem": ""
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("A mensagem é obrigatória."));

        verifyNoInteractions(assistenteService);
    }

    @Test
    void retornaErroQuandoMensagemNaoForInformada() throws Exception {
        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "conversaId": "conversa-1"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("A mensagem é obrigatória."));

        verifyNoInteractions(assistenteService);
    }

    @Test
    void retornaErroQuandoIdentificadorDaConversaNaoForInformado()
            throws Exception {

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "mensagem": "Analise a situação financeira."
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("O identificador da conversa é obrigatório."));

        verifyNoInteractions(assistenteService);
    }

    @Test
    void retornaErroQuandoIdentificadorDaConversaForVazio()
            throws Exception {

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "conversaId": "",
                                  "mensagem": "Analise a situação financeira."
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("O identificador da conversa é obrigatório."));

        verifyNoInteractions(assistenteService);
    }

    @Test
    void retornaErroQuandoIdentificadorDoClienteForNegativo()
            throws Exception {

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "conversaId": "conversa-1",
                                  "mensagem": "Analise a situação financeira.",
                                  "clienteId": -1,
                                  "dataReferencia": "2026-11-30"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("O identificador do cliente deve ser positivo."));

        verifyNoInteractions(assistenteService);
    }

    @Test
    void retornaErroQuandoIdentificadorDoClienteForZero()
            throws Exception {

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "conversaId": "conversa-1",
                                  "mensagem": "Analise a situação financeira.",
                                  "clienteId": 0
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("O identificador do cliente deve ser positivo."));

        verifyNoInteractions(assistenteService);
    }

    @Test
    void retornaErroQuandoDataDeReferenciaForInvalida()
            throws Exception {

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "conversaId": "conversa-1",
                                  "mensagem": "Analise a situação financeira.",
                                  "clienteId": 543,
                                  "dataReferencia": "data-invalida"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message")
                        .value("Corpo da requisição inválido."));

        verifyNoInteractions(assistenteService);
    }

    @Test
    void retornaServicoIndisponivelQuandoGroqFalhar()
            throws Exception {

        when(assistenteService.conversar(
                "1:ADMINISTRADOR:conversa-1",
                "Analise a situação financeira.",
                543L,
                referencia)).thenThrow(new ServicoIndisponivelException(
                "Não foi possível obter uma resposta da assistente."));

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "conversaId": "conversa-1",
                                  "mensagem": "Analise a situação financeira.",
                                  "clienteId": 543,
                                  "dataReferencia": "2026-11-30"
                                }
                                """))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message")
                        .value("Não foi possível obter uma resposta da assistente."));
    }

    @Test
    void deveIsolarConversasDeUsuariosDiferentes() throws Exception {
        String payload = """
                {
                  "conversaId": "conversa-1",
                  "mensagem": "Analise a carteira."
                }
                """;

        when(assistenteService.conversar(
                "1:ADMINISTRADOR:conversa-1",
                "Analise a carteira.",
                null,
                null)).thenReturn("Resposta do primeiro usuário.");

        when(assistenteService.conversar(
                "2:ADMINISTRADOR:conversa-1",
                "Analise a carteira.",
                null,
                null)).thenReturn("Resposta do segundo usuário.");

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resposta")
                        .value("Resposta do primeiro usuário."));

        autenticar(2L, PerfilAcesso.ADMINISTRADOR);

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resposta")
                        .value("Resposta do segundo usuário."));

        verify(assistenteService).conversar(
                "1:ADMINISTRADOR:conversa-1",
                "Analise a carteira.",
                null,
                null);

        verify(assistenteService).conversar(
                "2:ADMINISTRADOR:conversa-1",
                "Analise a carteira.",
                null,
                null);
    }

    @Test
    void deveIsolarConversasQuandoPerfilForAlterado() throws Exception {
        String payload = """
                {
                  "conversaId": "conversa-1",
                  "mensagem": "Analise os riscos."
                }
                """;

        when(assistenteService.conversar(
                "1:ADMINISTRADOR:conversa-1",
                "Analise os riscos.",
                null,
                null)).thenReturn("Resposta do administrador.");

        when(assistenteService.conversar(
                "1:ANALISTA_DE_RISCOS:conversa-1",
                "Analise os riscos.",
                null,
                null)).thenReturn("Resposta do analista.");

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resposta")
                        .value("Resposta do administrador."));

        autenticar(1L, PerfilAcesso.ANALISTA_DE_RISCOS);

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.resposta")
                        .value("Resposta do analista."));

        verify(assistenteService).conversar(
                "1:ADMINISTRADOR:conversa-1",
                "Analise os riscos.",
                null,
                null);

        verify(assistenteService).conversar(
                "1:ANALISTA_DE_RISCOS:conversa-1",
                "Analise os riscos.",
                null,
                null);
    }

    private void autenticar(Long id, PerfilAcesso perfil) {
        Usuario usuario = mock(Usuario.class);
        when(usuario.getId()).thenReturn(id);
        when(usuario.getPerfil()).thenReturn(perfil);

        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(usuario, null, List.of()));
    }
}