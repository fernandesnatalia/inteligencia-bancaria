package br.com.inteligencia.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "indicadores_financeiros",
        uniqueConstraints = @UniqueConstraint(
                columnNames = {"cliente_id", "data_referencia", "periodo_dias", "origem_dados"}))
public class IndicadorFinanceiro extends ResultadoAnalitico {

    @Column(precision = 19, scale = 4)
    private BigDecimal entradas;

    @Column(precision = 19, scale = 4)
    private BigDecimal saidas;

    @Column(precision = 19, scale = 4)
    private BigDecimal resultadoFinanceiro;

    @Column(precision = 19, scale = 4)
    private BigDecimal saldoConsolidado;

    @Column(precision = 19, scale = 4)
    private BigDecimal saldoMedio;

    @Column(precision = 19, scale = 8)
    private BigDecimal comprometimentoEntradas;

    @Column(precision = 19, scale = 8)
    private BigDecimal variacaoEntradas;

    @Column(precision = 19, scale = 8)
    private BigDecimal variacaoSaidas;

    @Column(precision = 19, scale = 8)
    private BigDecimal capacidadePoupanca;

    @Column(precision = 19, scale = 4)
    private BigDecimal ticketMedio;

    private Integer frequenciaTransacional;

    @ElementCollection
    @CollectionTable(name = "indicadores_distribuicao_despesas", joinColumns = @JoinColumn(name = "indicador_id"))
    @MapKeyColumn(name = "categoria")
    @Column(name = "valor", precision = 19, scale = 8)
    private Map<String, BigDecimal> distribuicaoDespesas = new HashMap<>();

    @ElementCollection
    @CollectionTable(name = "indicadores_distribuicao_recursos", joinColumns = @JoinColumn(name = "indicador_id"))
    @MapKeyColumn(name = "instituicao")
    @Column(name = "valor", precision = 19, scale = 8)
    private Map<String, BigDecimal> distribuicaoRecursosInstituicao = new HashMap<>();

    @Column(precision = 19, scale = 8)
    private BigDecimal frequenciaRecebimentosRecorrentes;

    @Column(precision = 19, scale = 8)
    private BigDecimal coeficienteVariacaoRecebimentos;

    @Column(precision = 19, scale = 4)
    private BigDecimal totalPagamentosParcelas;

    @Column(precision = 19, scale = 8)
    private BigDecimal comprometimentoParcelas;

    public BigDecimal getEntradas() {
        return entradas;
    }

    public void setEntradas(BigDecimal entradas) {
        this.entradas = entradas;
    }

    public BigDecimal getSaidas() {
        return saidas;
    }

    public void setSaidas(BigDecimal saidas) {
        this.saidas = saidas;
    }

    public BigDecimal getResultadoFinanceiro() {
        return resultadoFinanceiro;
    }

    public void setResultadoFinanceiro(BigDecimal resultadoFinanceiro) {
        this.resultadoFinanceiro = resultadoFinanceiro;
    }

    public BigDecimal getSaldoConsolidado() {
        return saldoConsolidado;
    }

    public void setSaldoConsolidado(BigDecimal saldoConsolidado) {
        this.saldoConsolidado = saldoConsolidado;
    }

    public BigDecimal getSaldoMedio() {
        return saldoMedio;
    }

    public void setSaldoMedio(BigDecimal saldoMedio) {
        this.saldoMedio = saldoMedio;
    }

    public BigDecimal getComprometimentoEntradas() {
        return comprometimentoEntradas;
    }

    public void setComprometimentoEntradas(BigDecimal comprometimentoEntradas) {
        this.comprometimentoEntradas = comprometimentoEntradas;
    }

    public BigDecimal getVariacaoEntradas() {
        return variacaoEntradas;
    }

    public void setVariacaoEntradas(BigDecimal variacaoEntradas) {
        this.variacaoEntradas = variacaoEntradas;
    }

    public BigDecimal getVariacaoSaidas() {
        return variacaoSaidas;
    }

    public void setVariacaoSaidas(BigDecimal variacaoSaidas) {
        this.variacaoSaidas = variacaoSaidas;
    }

    public BigDecimal getCapacidadePoupanca() {
        return capacidadePoupanca;
    }

    public void setCapacidadePoupanca(BigDecimal capacidadePoupanca) {
        this.capacidadePoupanca = capacidadePoupanca;
    }

    public BigDecimal getTicketMedio() {
        return ticketMedio;
    }

    public void setTicketMedio(BigDecimal ticketMedio) {
        this.ticketMedio = ticketMedio;
    }

    public Integer getFrequenciaTransacional() {
        return frequenciaTransacional;
    }

    public void setFrequenciaTransacional(Integer frequenciaTransacional) {
        this.frequenciaTransacional = frequenciaTransacional;
    }

    public Map<String, BigDecimal> getDistribuicaoDespesas() {
        return distribuicaoDespesas;
    }

    public void setDistribuicaoDespesas(Map<String, BigDecimal> distribuicaoDespesas) {
        this.distribuicaoDespesas = distribuicaoDespesas;
    }

    public Map<String, BigDecimal> getDistribuicaoRecursosInstituicao() {
        return distribuicaoRecursosInstituicao;
    }

    public void setDistribuicaoRecursosInstituicao(
            Map<String, BigDecimal> distribuicaoRecursosInstituicao) {

        this.distribuicaoRecursosInstituicao = distribuicaoRecursosInstituicao;
    }

    public BigDecimal getFrequenciaRecebimentosRecorrentes() {
        return frequenciaRecebimentosRecorrentes;
    }

    public void setFrequenciaRecebimentosRecorrentes(
            BigDecimal frequenciaRecebimentosRecorrentes) {

        this.frequenciaRecebimentosRecorrentes = frequenciaRecebimentosRecorrentes;
    }

    public BigDecimal getCoeficienteVariacaoRecebimentos() {
        return coeficienteVariacaoRecebimentos;
    }

    public void setCoeficienteVariacaoRecebimentos(
            BigDecimal coeficienteVariacaoRecebimentos) {

        this.coeficienteVariacaoRecebimentos = coeficienteVariacaoRecebimentos;
    }

    public BigDecimal getTotalPagamentosParcelas() {
        return totalPagamentosParcelas;
    }

    public void setTotalPagamentosParcelas(BigDecimal totalPagamentosParcelas) {
        this.totalPagamentosParcelas = totalPagamentosParcelas;
    }

    public BigDecimal getComprometimentoParcelas() {
        return comprometimentoParcelas;
    }

    public void setComprometimentoParcelas(BigDecimal comprometimentoParcelas) {
        this.comprometimentoParcelas = comprometimentoParcelas;
    }
}