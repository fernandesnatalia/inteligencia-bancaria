package br.com.inteligencia.integration;

import br.com.inteligencia.dto.integration.IndicadoresRequest;
import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import java.util.List;

@Component
public class CalculadoraIndicadoresAdapter {

    private final RestClient pythonRestClient;

    public CalculadoraIndicadoresAdapter(RestClient pythonRestClient) {
        this.pythonRestClient = pythonRestClient;
    }

    public IndicadoresResponse calcular(IndicadoresRequest request) {
        try {
            IndicadoresResponse response = pythonRestClient
                    .post()
                    .uri("/indicadores/calcular")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(IndicadoresResponse.class);

            if (response == null) {
                throw new ServicoIndisponivelException("O serviço de indicadores retornou uma resposta vazia.");
            }

            return response;

        } catch (RestClientException e) {
            throw new ServicoIndisponivelException("Não foi possível calcular os indicadores financeiros.");
        }
    }

    public List<IndicadoresResponse> calcularLote(List<IndicadoresRequest> requests) {
        try {
            IndicadoresResponse[] response = pythonRestClient
                    .post()
                    .uri("/indicadores/calcular/lote")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requests)
                    .retrieve()
                    .body(IndicadoresResponse[].class);

            if (response == null || response.length != requests.size()) {
                throw new ServicoIndisponivelException("O serviço de indicadores retornou um lote inválido.");
            }

            return List.of(response);

        } catch (RestClientException e) {
            throw new ServicoIndisponivelException("Não foi possível calcular os indicadores financeiros em lote.");
        }
    }
}