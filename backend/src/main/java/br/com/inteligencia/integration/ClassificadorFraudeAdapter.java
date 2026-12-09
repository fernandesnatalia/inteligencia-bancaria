package br.com.inteligencia.integration;

import br.com.inteligencia.dto.integration.FraudeRequest;
import br.com.inteligencia.dto.integration.FraudeResponse;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import java.util.Arrays;
import java.util.List;

@Component
public class ClassificadorFraudeAdapter {

    private final RestClient pythonRestClient;

    public ClassificadorFraudeAdapter(RestClient pythonRestClient) {
        this.pythonRestClient = pythonRestClient;
    }

    public FraudeResponse prever(FraudeRequest request) {
        try {
            FraudeResponse response = pythonRestClient
                    .post()
                    .uri("/fraudes/prever")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(FraudeResponse.class);

            if (response == null) {
                throw new ServicoIndisponivelException("O detector de fraudes retornou uma resposta vazia.");
            }

            return response;

        } catch (RestClientException e) {
            throw new ServicoIndisponivelException("Não foi possível realizar a classificação de fraude.");
        }
    }

    public List<FraudeResponse> preverLote(List<FraudeRequest> requests) {
        try {
            FraudeResponse[] response = pythonRestClient
                    .post()
                    .uri("/fraudes/prever/lote")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requests)
                    .retrieve()
                    .body(FraudeResponse[].class);

            if (response == null || response.length != requests.size()) {
                throw new ServicoIndisponivelException("O detector de fraudes retornou um lote inválido.");
            }

            return Arrays.asList(response);

        } catch (RestClientException e) {
            throw new ServicoIndisponivelException("Não foi possível realizar a classificação de fraudes em lote.");
        }
    }
}