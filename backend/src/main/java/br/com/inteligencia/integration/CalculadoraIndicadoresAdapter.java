package br.com.inteligencia.integration;

import br.com.inteligencia.dto.integration.IndicadoresRequest;
import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import java.util.List;

@Component
public class CalculadoraIndicadoresAdapter {

    private final RestClient pythonRestClient;

    private static final Logger logger = LoggerFactory.getLogger(CalculadoraIndicadoresAdapter.class);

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
            logger.error(
                    "Falha ao calcular indicadores em lote no serviço Python. Quantidade de requisições: {}",
                    requests.size(), e
            );

            throw new ServicoIndisponivelException("Não foi possível calcular os indicadores financeiros em lote.");
        }
    }
}