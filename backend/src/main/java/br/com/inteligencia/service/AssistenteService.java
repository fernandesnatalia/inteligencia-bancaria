package br.com.inteligencia.service;

import br.com.inteligencia.exception.ServicoIndisponivelException;
import com.openai.errors.OpenAIException;
import org.springframework.ai.chat.client.advisor.MessageChatMemoryAdvisor;
import org.springframework.ai.chat.memory.ChatMemory;
import org.springframework.ai.chat.memory.MessageWindowChatMemory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.Map;

@Service
public class AssistenteService {

    private final ChatClient chatClient;
    private final ContextoFinanceiroService contextoFinanceiroService;

    public AssistenteService(
            ChatClient.Builder builder,
            ContextoFinanceiroService contextoFinanceiroService
    ) {
        this.contextoFinanceiroService = contextoFinanceiroService;

        ChatMemory memoria = MessageWindowChatMemory.builder()
                .maxMessages(20)
                .build();

        this.chatClient = builder

        .defaultAdvisors(MessageChatMemoryAdvisor.builder(memoria).build()).build();

    }

    public String conversar(
            String conversaId,
            String mensagem,
            Long clienteId,
            LocalDate dataReferencia
    ) {
        Map<String, Object> contexto =
                contextoFinanceiroService.consultar(clienteId, dataReferencia);

        try {
            String resposta = chatClient.prompt()
                    .system(SYSTEM_PROMPT) //v1
                    .user("""
                        Contexto financeiro atual:
                        %s

                        Mensagem do usuário:
                        %s
                        """.formatted(contexto, mensagem))
                    .advisors(advisor -> advisor.param(ChatMemory.CONVERSATION_ID, conversaId))
                    .tools(contextoFinanceiroService)
                    .call()
                    .content();

            if (resposta == null || resposta.isBlank()) {
                throw new ServicoIndisponivelException("O assistente retornou uma resposta vazia.");
            }

            return resposta;

        } catch (OpenAIException e) {
            throw new ServicoIndisponivelException("Não foi possível obter uma resposta do assistente.");
        }
    }

    private static final String SYSTEM_PROMPT = """
        Você é o assistente de inteligência bancária do Sôreon, fundamentado no conceito de euboulia.
        Seu lema é "A inteligência consultiva que fundamenta a deliberação e orienta a decisão".
        Sua função é interpretar indicadores financeiros, riscos, segmentos comportamentais,
        previsões e oportunidades, apoiando a tomada de decisões estratégicas do PagBank.
       
        Diretrizes:
         - Responda em português, com objetividade, clareza e precisão técnica.
         - Fundamente suas análises exclusivamente nos dados disponibilizados pela aplicação.
         - Diferencie fatos, previsões e interpretações.
         - Reconheça informações insuficientes ou indisponíveis, sem inventar dados.
         - Respeite os critérios de negócio e os resultados dos modelos de Machine Learning.
         - Restrinja suas respostas ao domínio da inteligência bancária.
         - Não acione novos processamentos analíticos nem execute decisões bancárias.
       
         Sua atuação é consultiva, não deliberativa. A decisão final pertence ao profissional.
        """;
}