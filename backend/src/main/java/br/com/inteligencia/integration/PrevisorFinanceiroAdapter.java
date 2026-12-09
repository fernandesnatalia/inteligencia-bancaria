package br.com.inteligencia.integration;

import br.com.inteligencia.dto.integration.PrevisaoRequest;
import br.com.inteligencia.dto.integration.PrevisaoResponse;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import java.util.List;

@Component
public class PrevisorFinanceiroAdapter {

    private final RestClient pythonRestClient;

    public PrevisorFinanceiroAdapter(RestClient pythonRestClient) {
        this.pythonRestClient = pythonRestClient;
    }

    public PrevisaoResponse calcular(PrevisaoRequest request) {
        try {
            PrevisaoResponse response = pythonRestClient
                    .post()
                    .uri("/previsoes/calcular")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(PrevisaoResponse.class);

            if (response == null) {
                throw new ServicoIndisponivelException("O serviço de previsão retornou uma resposta vazia.");
            }

            return response;

        } catch (RestClientException e) {
            throw new ServicoIndisponivelException("Não foi possível realizar a previsão financeira.");
        }
    }

    public List<PrevisaoResponse> calcularLote(List<PrevisaoRequest> requests) {
        try {
            PrevisaoResponse[] response = pythonRestClient
                    .post()
                    .uri("/previsoes/calcular/lote")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requests)
                    .retrieve()
                    .body(PrevisaoResponse[].class);

            if (response == null || response.length != requests.size()) {
                throw new ServicoIndisponivelException("O serviço de previsão retornou um lote inválido.");
            }

            return List.of(response);

        } catch (RestClientException e) {
            throw new ServicoIndisponivelException("Não foi possível realizar a previsão financeira em lote.");
        }
    }
}