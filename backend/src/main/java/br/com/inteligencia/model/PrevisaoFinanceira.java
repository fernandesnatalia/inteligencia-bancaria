package br.com.inteligencia.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;

@Entity
@Table(name = "previsoes_financeiras",
        uniqueConstraints = @UniqueConstraint(
                columnNames = {"cliente_id", "data_referencia", "periodo_dias", "origem_dados", "horizonte_dias"}))
public class PrevisaoFinanceira extends ResultadoAnalitico {

    @Column(nullable = false)
    private Integer horizonteDias;

    @Column(precision = 19, scale = 4)
    private BigDecimal resultadoFinanceiroPrevisto;

    public Integer getHorizonteDias() {
        return horizonteDias;
    }

    public void setHorizonteDias(Integer horizonteDias) {
        this.horizonteDias = horizonteDias;
    }

    public BigDecimal getResultadoFinanceiroPrevisto() {
        return resultadoFinanceiroPrevisto;
    }

    public void setResultadoFinanceiroPrevisto(
            BigDecimal resultadoFinanceiroPrevisto) {

        this.resultadoFinanceiroPrevisto = resultadoFinanceiroPrevisto;
    }
}