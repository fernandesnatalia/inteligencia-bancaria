package br.com.inteligencia.service;

import br.com.inteligencia.dto.CaracterizacaoClienteResponse;
import br.com.inteligencia.dto.CarteiraSegmentacaoResponse;
import br.com.inteligencia.dto.IndicadorFinanceiroResponse;
import br.com.inteligencia.dto.SegmentacaoClienteResponse;
import br.com.inteligencia.exception.NaoEncontradoException;
import br.com.inteligencia.exception.RequisicaoInvalidaException;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.SegmentacaoCliente;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.SegmentacaoClienteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

@Service
@Transactional(readOnly = true)
public class CustomerIntelligenceService {

    private static final int PERIODO = 90;
    private static final OrigemDados ORIGEM = OrigemDados.PAGBANK;

    private final SegmentacaoClienteService segmentacaoClienteService;
    private final IndicadorFinanceiroService indicadorFinanceiroService;
    private final SegmentacaoClienteRepository segmentacaoClienteRepository;

    public CustomerIntelligenceService(
            SegmentacaoClienteService segmentacaoClienteService,
            IndicadorFinanceiroService indicadorFinanceiroService,
            SegmentacaoClienteRepository segmentacaoClienteRepository
    ) {
        this.segmentacaoClienteService = segmentacaoClienteService;
        this.indicadorFinanceiroService = indicadorFinanceiroService;
        this.segmentacaoClienteRepository = segmentacaoClienteRepository;
    }

    public CaracterizacaoClienteResponse consultarCliente(
            Long clienteId,
            LocalDate dataReferencia
    ) {
        validarData(dataReferencia);

        SegmentacaoClienteResponse segmentacao = segmentacaoClienteService.consultar(
                clienteId, dataReferencia, PERIODO, ORIGEM);

        IndicadorFinanceiroResponse indicadores = indicadorFinanceiroService.consultar(
                clienteId, dataReferencia, PERIODO, ORIGEM);

        return new CaracterizacaoClienteResponse(
                clienteId,
                segmentacao,
                indicadores
        );
    }

    public CarteiraSegmentacaoResponse consultarCarteira(
            LocalDate dataReferencia
    ) {
        validarData(dataReferencia);

        List<SegmentacaoCliente> segmentacoes = segmentacaoClienteRepository
                .findAllByDataReferenciaAndPeriodoDiasAndOrigemDados(
                        dataReferencia, PERIODO, ORIGEM);

        if (segmentacoes.isEmpty()) {
            throw new NaoEncontradoException("Segmentações da carteira não encontradas.");
        }

        Map<String, Long> distribuicao = new TreeMap<>();
        long clientesSegmentados = 0;

        for (SegmentacaoCliente segmentacao : segmentacoes) {
            if (segmentacao.getStatus() == StatusResultado.PROCESSADO
                    && segmentacao.getSegmento() != null
                    && !segmentacao.getSegmento().isBlank()) {

                distribuicao.merge(segmentacao.getSegmento(), 1L, Long::sum);
                clientesSegmentados++;
            }
        }

        return new CarteiraSegmentacaoResponse(
                dataReferencia,
                PERIODO,
                ORIGEM,
                segmentacoes.size(),
                clientesSegmentados,
                segmentacoes.size() - clientesSegmentados,
                distribuicao
        );
    }

    public Map<String, String> consultarCaracteristicasSegmentos() {
        return Map.of(
                "Baixa movimentação financeira",
                "Menores volumes de entradas e saídas, menor ticket médio e menor frequência transacional. Resultado financeiro e saldo consolidado médios negativos.",

                "Pressão financeira elevada",
                "Maior volume de saídas, maior ticket médio, saldo consolidado médio significativamente negativo e maior déficit financeiro médio.",

                "Alta atividade transacional",
                "Maior volume de entradas, maior frequência transacional e saldo consolidado médio positivo, embora as saídas médias superem as entradas médias."
        );
    }

    private void validarData(LocalDate dataReferencia) {
        if (dataReferencia == null) {
            throw new RequisicaoInvalidaException("A data de referência é obrigatória.");
        }
    }
}