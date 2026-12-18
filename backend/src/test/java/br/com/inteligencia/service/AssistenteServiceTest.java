package br.com.inteligencia.service;

import br.com.inteligencia.exception.ServicoIndisponivelException;
import com.openai.errors.OpenAIException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.ai.chat.client.ChatClient;
import java.time.LocalDate;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.RETURNS_SELF;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AssistenteServiceTest {

    private final ChatClient.Builder builder =
            mock(ChatClient.Builder.class, RETURNS_SELF);

    private final ChatClient chatClient =
            mock(ChatClient.class);

    private final ChatClient.ChatClientRequestSpec requestSpec =
            mock(ChatClient.ChatClientRequestSpec.class, RETURNS_SELF);

    private final ChatClient.CallResponseSpec responseSpec =
            mock(ChatClient.CallResponseSpec.class);

    private final ContextoFinanceiroService contextoFinanceiroService =
            mock(ContextoFinanceiroService.class);

    private final LocalDate referencia = LocalDate.of(2026, 11, 30);

    private AssistenteService service;

    @BeforeEach
    void configurar() {
        when(builder.build()).thenReturn(chatClient);
        when(chatClient.prompt()).thenReturn(requestSpec);
        when(requestSpec.call()).thenReturn(responseSpec);
        when(responseSpec.content()).thenReturn("Resposta da assistente.");

        when(contextoFinanceiroService.consultar(any(), any())).thenReturn(Map.of());

        service = new AssistenteService(builder, contextoFinanceiroService);
    }

    @Test
    void retornaRespostaDaAssistente() {
        String resultado = service.conversar(
                "conversa-1",
                "Analise a situação financeira.",
                543L,
                referencia);

        assertEquals("Resposta da assistente.", resultado);

        verify(contextoFinanceiroService).consultar(543L, referencia);
        verify(requestSpec).system(anyString());
        verify(requestSpec).user(contains("Analise a situação financeira."));
        verify(requestSpec).tools(contextoFinanceiroService);
    }

    @Test
    void encaminhaContextoFinanceiroAoModelo() {
        when(contextoFinanceiroService.consultar(543L, referencia))
                .thenReturn(Map.of(
                        "identificadorCliente", "CLI-00001002",
                        "riscoFinanceiro", "ALTO"));

        service.conversar(
                "conversa-1",
                "Qual é o risco financeiro?",
                543L,
                referencia);

        verify(requestSpec).user(contains(
                "identificadorCliente=CLI-00001002"));

        verify(requestSpec).user(contains("riscoFinanceiro=ALTO"));
    }

    @Test
    void recuperaContextoFinanceiroDaMesmaConversa() {
        service.conversar(
                "conversa-1",
                "Analise a situação financeira.",
                543L,
                referencia);

        service.conversar(
                "conversa-1",
                "Quais são os principais riscos?",
                null,
                null);

        verify(contextoFinanceiroService, times(2))
                .consultar(543L, referencia);
    }

    @Test
    void naoCompartilhaContextoEntreConversas() {
        service.conversar(
                "conversa-1",
                "Analise a situação financeira.",
                543L,
                referencia);

        service.conversar(
                "conversa-2",
                "Quais são os principais riscos?",
                null,
                null);

        verify(contextoFinanceiroService).consultar(543L, referencia);
        verify(contextoFinanceiroService).consultar(null, null);
    }

    @Test
    void atualizaContextoQuandoNovoClienteEDataSaoInformados() {
        LocalDate novaReferencia = LocalDate.of(2026, 10, 31);

        service.conversar(
                "conversa-1",
                "Analise o primeiro cliente.",
                543L,
                referencia);

        service.conversar(
                "conversa-1",
                "Analise outro cliente.",
                544L,
                novaReferencia);

        service.conversar(
                "conversa-1",
                "Quais são os riscos?",
                null,
                null);

        verify(contextoFinanceiroService).consultar(543L, referencia);

        verify(contextoFinanceiroService, times(2))
                .consultar(544L, novaReferencia);
    }

    @Test
    void atualizaContextoIndividualParaCarteira() {
        service.conversar(
                "conversa-1",
                "Analise o cliente.",
                543L,
                referencia);

        service.conversar(
                "conversa-1",
                "Analise a carteira.",
                null,
                referencia);

        service.conversar(
                "conversa-1",
                "Quais são as prioridades?",
                null,
                null);

        verify(contextoFinanceiroService).consultar(543L, referencia);

        verify(contextoFinanceiroService, times(2))
                .consultar(null, referencia);
    }

    @Test
    void naoReutilizaDataAnteriorQuandoSomenteNovoClienteEInformado() {
        service.conversar(
                "conversa-1",
                "Analise o primeiro cliente.",
                543L,
                referencia);

        service.conversar(
                "conversa-1",
                "Analise outro cliente.",
                544L,
                null);

        verify(contextoFinanceiroService).consultar(543L, referencia);
        verify(contextoFinanceiroService).consultar(544L, null);
    }

    @Test
    void lancaExcecaoQuandoRespostaForNula() {
        when(responseSpec.content()).thenReturn(null);

        var excecao = assertThrows(
                ServicoIndisponivelException.class,
                () -> service.conversar(
                        "conversa-1",
                        "Analise a situação financeira.",
                        543L,
                        referencia));

        assertEquals(
                "A assistente retornou uma resposta vazia.",
                excecao.getMessage());
    }

    @Test
    void lancaExcecaoQuandoRespostaForVazia() {
        when(responseSpec.content()).thenReturn("   ");

        var excecao = assertThrows(
                ServicoIndisponivelException.class,
                () -> service.conversar(
                        "conversa-1",
                        "Analise a situação financeira.",
                        543L,
                        referencia));

        assertEquals(
                "A assistente retornou uma resposta vazia.",
                excecao.getMessage());
    }

    @Test
    void trataIndisponibilidadeDoGroq() {
        when(responseSpec.content())
                .thenThrow(mock(OpenAIException.class));

        var excecao = assertThrows(
                ServicoIndisponivelException.class,
                () -> service.conversar(
                        "conversa-1",
                        "Analise a situação financeira.",
                        543L,
                        referencia));

        assertEquals(
                "Não foi possível obter uma resposta da assistente.",
                excecao.getMessage());
    }
}