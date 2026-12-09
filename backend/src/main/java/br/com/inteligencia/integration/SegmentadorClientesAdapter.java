package br.com.inteligencia.integration;

import br.com.inteligencia.dto.integration.SegmentoRequest;
import br.com.inteligencia.dto.integration.SegmentoResponse;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import java.util.List;

@Component
public class SegmentadorClientesAdapter {

    private final RestClient pythonRestClient;

    public SegmentadorClientesAdapter(RestClient pythonRestClient) {
        this.pythonRestClient = pythonRestClient;
    }

    public SegmentoResponse classificar(SegmentoRequest request) {
        try {
            SegmentoResponse response = pythonRestClient
                    .post()
                    .uri("/segmentos/classificar")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(SegmentoResponse.class);

            if (response == null) {
                throw new ServicoIndisponivelException("O serviço de segmentação retornou uma resposta vazia.");
            }

            return response;

        } catch (RestClientException e) {
            throw new ServicoIndisponivelException("Não foi possível realizar a segmentação do cliente.");
        }
    }

    public List<SegmentoResponse> classificarLote(List<SegmentoRequest> requests) {
        try {
            SegmentoResponse[] response = pythonRestClient
                    .post()
                    .uri("/segmentos/classificar/lote")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requests)
                    .retrieve()
                    .body(SegmentoResponse[].class);

            if (response == null || response.length != requests.size()) {
                throw new ServicoIndisponivelException("O serviço de segmentação retornou um lote inválido.");
            }

            return List.of(response);

        } catch (RestClientException e) {
            throw new ServicoIndisponivelException("Não foi possível realizar a segmentação em lote.");
        }
    }
}