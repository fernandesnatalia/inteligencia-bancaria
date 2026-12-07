package br.com.inteligencia.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "avaliacoes_financeiras",
        uniqueConstraints = @UniqueConstraint(columnNames = {"cliente_id", "data_referencia", "periodo_dias", "origem_dados"}))
public class AvaliacaoFinanceira extends ResultadoAnalitico {

    private String classificacao;

    @ElementCollection
    @CollectionTable(
            name = "avaliacoes_financeiras_evidencias",
            joinColumns = @JoinColumn(name = "avaliacao_id")
    )
    @Column(name = "evidencia", nullable = false, length = 1000)
    private List<String> evidencias = new ArrayList<>();

    public String getClassificacao() {
        return classificacao;
    }

    public void setClassificacao(String classificacao) {
        this.classificacao = classificacao;
    }

    public List<String> getEvidencias() {
        return evidencias;
    }

    public void setEvidencias(List<String> evidencias) {
        this.evidencias = evidencias;
    }
}