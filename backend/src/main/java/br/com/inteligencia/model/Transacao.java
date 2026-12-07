package br.com.inteligencia.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "transacoes",
        uniqueConstraints = @UniqueConstraint(
                columnNames = {"id_transacao", "instituicao_origem"}
        )
)
public class Transacao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "id_transacao", nullable = false)
    private Long idTransacao;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "conta_bancaria_id", nullable = false)
    private ContaBancaria contaBancaria;

    @Enumerated(EnumType.STRING)
    @Column(name = "instituicao_origem", nullable = false)
    private InstituicaoFinanceira instituicaoOrigem;

    @Column(nullable = false)
    private LocalDateTime dataHora;

    private String contaOrigem;

    private String contaDestino;

    @Column(nullable = false)
    private String tipoTransacao;

    private String modalidade;

    private String categoria;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DirecaoTransacao direcao;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal valor;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal saldoAntes;

    @Column(nullable = false, precision = 19, scale = 2)
    private BigDecimal saldoDepois;

    @Column(nullable = false)
    private boolean transferenciaMesmoTitular;

    private String destinoNovo;

    private Integer idadeContaDestinoDias;

    private Integer transacoes24h;

    public Long getId() {
        return id;
    }

    public Long getIdTransacao() {
        return idTransacao;
    }

    public void setIdTransacao(Long idTransacao) {
        this.idTransacao = idTransacao;
    }

    public ContaBancaria getContaBancaria() {
        return contaBancaria;
    }

    public void setContaBancaria(ContaBancaria contaBancaria) {
        this.contaBancaria = contaBancaria;
    }

    public InstituicaoFinanceira getInstituicaoOrigem() {
        return instituicaoOrigem;
    }

    public void setInstituicaoOrigem(InstituicaoFinanceira instituicaoOrigem) {
        this.instituicaoOrigem = instituicaoOrigem;
    }

    public LocalDateTime getDataHora() {
        return dataHora;
    }

    public void setDataHora(LocalDateTime dataHora) {
        this.dataHora = dataHora;
    }

    public String getContaOrigem() {
        return contaOrigem;
    }

    public void setContaOrigem(String contaOrigem) {
        this.contaOrigem = contaOrigem;
    }

    public String getContaDestino() {
        return contaDestino;
    }

    public void setContaDestino(String contaDestino) {
        this.contaDestino = contaDestino;
    }

    public String getTipoTransacao() {
        return tipoTransacao;
    }

    public void setTipoTransacao(String tipoTransacao) {
        this.tipoTransacao = tipoTransacao;
    }

    public String getModalidade() {
        return modalidade;
    }

    public void setModalidade(String modalidade) {
        this.modalidade = modalidade;
    }

    public String getCategoria() {
        return categoria;
    }

    public void setCategoria(String categoria) {
        this.categoria = categoria;
    }

    public DirecaoTransacao getDirecao() {
        return direcao;
    }

    public void setDirecao(DirecaoTransacao direcao) {
        this.direcao = direcao;
    }

    public BigDecimal getValor() {
        return valor;
    }

    public void setValor(BigDecimal valor) {
        this.valor = valor;
    }

    public BigDecimal getSaldoAntes() {
        return saldoAntes;
    }

    public void setSaldoAntes(BigDecimal saldoAntes) {
        this.saldoAntes = saldoAntes;
    }

    public BigDecimal getSaldoDepois() {
        return saldoDepois;
    }

    public void setSaldoDepois(BigDecimal saldoDepois) {
        this.saldoDepois = saldoDepois;
    }

    public boolean isTransferenciaMesmoTitular() {
        return transferenciaMesmoTitular;
    }

    public void setTransferenciaMesmoTitular(boolean transferenciaMesmoTitular) {
        this.transferenciaMesmoTitular = transferenciaMesmoTitular;
    }

    public String getDestinoNovo() {
        return destinoNovo;
    }

    public void setDestinoNovo(String destinoNovo) {
        this.destinoNovo = destinoNovo;
    }

    public Integer getIdadeContaDestinoDias() {
        return idadeContaDestinoDias;
    }

    public void setIdadeContaDestinoDias(Integer idadeContaDestinoDias) {
        this.idadeContaDestinoDias = idadeContaDestinoDias;
    }

    public Integer getTransacoes24h() {
        return transacoes24h;
    }

    public void setTransacoes24h(Integer transacoes24h) {
        this.transacoes24h = transacoes24h;
    }
}