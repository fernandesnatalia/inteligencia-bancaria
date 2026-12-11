package br.com.inteligencia.controller;

import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.exception.TratadorDeErros;
import br.com.inteligencia.service.AssistenteService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.time.LocalDate;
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
        mockMvc = MockMvcBuilders
                .standaloneSetup(new ChatController(assistenteService))
                .setControllerAdvice(new TratadorDeErros())
                .build();
    }

    @Test
    void retornaRespostaParaRequisicaoValida() throws Exception {
        when(assistenteService.conversar(
                "conversa-1",
                "Analise a situação financeira.",
                543L,
                referencia))
                .thenReturn("Resposta da assistente.");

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
                "conversa-1",
                "Analise a situação financeira.",
                543L,
                referencia);
    }

    @Test
    void permiteMensagemSemClienteEDataDeReferencia() throws Exception {
        when(assistenteService.conversar(
                "conversa-1",
                "Quais são os principais riscos?",
                null,
                null))
                .thenReturn("Resposta da assistente.");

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
                "conversa-1",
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
                "conversa-1",
                "Analise a situação financeira.",
                543L,
                referencia))
                .thenThrow(new ServicoIndisponivelException(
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
}