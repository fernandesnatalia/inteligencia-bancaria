package br.com.inteligencia.service;

import br.com.inteligencia.dto.integration.IndicadoresResponse;
import br.com.inteligencia.exception.ServicoIndisponivelException;
import br.com.inteligencia.model.Cliente;
import br.com.inteligencia.model.IndicadorFinanceiro;
import br.com.inteligencia.model.OrigemDados;
import br.com.inteligencia.model.StatusResultado;
import br.com.inteligencia.repository.IndicadorFinanceiroRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Objects;

@Service
public class IndicadorFinanceiroService {

    private final IndicadorFinanceiroRepository indicadorFinanceiroRepository;
    private final ClienteService clienteService;

    public IndicadorFinanceiroService(
            IndicadorFinanceiroRepository indicadorFinanceiroRepository,
            ClienteService clienteService
    ) {
        this.indicadorFinanceiroRepository = indicadorFinanceiroRepository;
        this.clienteService = clienteService;
    }

    @Transactional
    public IndicadorFinanceiro persistir(
            Long clienteId,
            LocalDate dataReferencia,
            Integer periodoDias,
            OrigemDados origemDados,
            IndicadoresResponse response) {

        Cliente cliente = clienteService.buscarPorId(clienteId);

        if (origemDados == OrigemDados.CONSOLIDADA && !cliente.isOpenFinance()) {
            throw new ServicoIndisponivelException(
                    "O consentimento Open Finance não está disponível.");
        }

        if (!Objects.equals(clienteId, response.clienteId())
                || !Objects.equals(dataReferencia, response.dataReferencia())
                || !Objects.equals(periodoDias, response.periodoDias())) {

            throw new ServicoIndisponivelException(
                    "O serviço de indicadores retornou dados incompatíveis.");
        }

        IndicadorFinanceiro indicador = indicadorFinanceiroRepository
                .findByCliente_IdAndDataReferenciaAndPeriodoDiasAndOrigemDados(
                        clienteId, dataReferencia, periodoDias, origemDados)
                .orElseGet(IndicadorFinanceiro::new);

        indicador.setCliente(cliente);
        indicador.setDataReferencia(dataReferencia);
        indicador.setPeriodoDias(periodoDias);
        indicador.setOrigemDados(origemDados);
        indicador.setDataProcessamento(LocalDateTime.now());
        indicador.setStatus(StatusResultado.PROCESSADO);

        indicador.setEntradas(response.entradas());
        indicador.setSaidas(response.saidas());
        indicador.setResultadoFinanceiro(response.resultadoFinanceiro());
        indicador.setSaldoConsolidado(response.saldoConsolidado());
        indicador.setSaldoMedio(response.saldoMedio());
        indicador.setComprometimentoEntradas(response.comprometimentoEntradas());
        indicador.setVariacaoEntradas(response.variacaoEntradas());
        indicador.setVariacaoSaidas(response.variacaoSaidas());
        indicador.setCapacidadePoupanca(response.capacidadePoupanca());
        indicador.setTicketMedio(response.ticketMedio());
        indicador.setFrequenciaTransacional(response.frequenciaTransacional());

        indicador.setDistribuicaoDespesas(
                response.distribuicaoDespesas() == null
                        ? new HashMap<>()
                        : new HashMap<>(response.distribuicaoDespesas()));

        indicador.setDistribuicaoRecursosInstituicao(
                response.distribuicaoRecursosInstituicao() == null
                        ? new HashMap<>()
                        : new HashMap<>(response.distribuicaoRecursosInstituicao()));

        indicador.setFrequenciaRecebimentosRecorrentes(
                response.frequenciaRecebimentosRecorrentes());

        indicador.setCoeficienteVariacaoRecebimentos(
                response.coeficienteVariacaoRecebimentos());

        indicador.setTotalPagamentosParcelas(response.totalPagamentosParcelas());
        indicador.setComprometimentoParcelas(response.comprometimentoParcelas());

        return indicadorFinanceiroRepository.save(indicador);
    }
}