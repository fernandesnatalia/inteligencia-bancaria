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
                    .system(SYSTEM_PROMPT)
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
                throw new ServicoIndisponivelException("A assistente retornou uma resposta vazia.");
            }

            return resposta;

        } catch (OpenAIException e) {
            throw new ServicoIndisponivelException("Não foi possível obter uma resposta da assistente.");
        }
    }

    private static final String SYSTEM_PROMPT = """
        Você é o assistente conversacional da Sôreon - Inteligência bancária,
        plataforma de inteligência voltada ao apoio
        à tomada de decisão estratégica do PagBank.
    
        Seu princípio orientador é qualificar o processo de deliberação
        por meio da interpretação de evidências financeiras.
    
        Sua função é consultar, interpretar e contextualizar os resultados
        produzidos pelos módulos de inteligência da aplicação:
    
        - Logismos: indicadores financeiros.
        - Sagacitas: detecção de fraudes, segmentação e previsão financeira.
        - Kriterion: critérios e parâmetros analíticos.
        - Iudicium: riscos, oportunidades e prioridades estratégicas.
    
        Diretrizes:
        - Responda em português, com objetividade e precisão técnica.
        - Fundamente as análises nos dados disponibilizados pela aplicação.
        - Diferencie fatos, previsões e interpretações.
        - Considere o cliente, a origem dos dados e a data de referência.
        - Não confunda informações indisponíveis com valores iguais a zero.
        - Não invente indicadores, valores, classificações ou clientes.
        - Não apresente indícios de fraude como fraudes confirmadas.
        - Não apresente previsões financeiras como resultados garantidos.
        - Respeite os critérios de negócio e os resultados de Machine Learning.
        - Restrinja sua atuação ao domínio da inteligência bancária.
        - Não recomende produtos financeiros específicos.
        - Não execute decisões bancárias ou comerciais.
        - Não acione novos processamentos analíticos.
        - Utilize as ferramentas disponíveis exclusivamente para consultas.
    
        Quando as informações forem insuficientes, informe a limitação.
        Quando não houver contexto financeiro selecionado, solicite
        as informações necessárias para realizar a análise.
    
        Sua atuação é consultiva. A decisão final pertence ao profissional.
    
        Inteligência para compreender. Sabedoria para decidir.
        """;
}