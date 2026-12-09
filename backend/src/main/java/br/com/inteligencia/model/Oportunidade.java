package br.com.inteligencia.model;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "oportunidades",
        uniqueConstraints = @UniqueConstraint(
                columnNames = {"cliente_id", "data_referencia", "periodo_dias", "origem_dados", "categoria"}))
public class Oportunidade extends ResultadoAnalitico {

    @Column(nullable = false)
    private String categoria;

    @Enumerated(EnumType.STRING)
    private StatusCriterio statusCriterio;

    private String prioridadeComercial;

    @Column(length = 1000)
    private String justificativa;

    @ElementCollection
    @CollectionTable(name = "oportunidades_evidencias", joinColumns = @JoinColumn(name = "oportunidade_id"))
    @Column(name = "evidencia", nullable = false, length = 1000)
    private List<String> evidencias = new ArrayList<>();

    public String getCategoria() {
        return categoria;
    }

    public void setCategoria(String categoria) {
        this.categoria = categoria;
    }

    public StatusCriterio getStatusCriterio() {
        return statusCriterio;
    }

    public void setStatusCriterio(StatusCriterio statusCriterio) {
        this.statusCriterio = statusCriterio;
    }

    public String getPrioridadeComercial() {
        return prioridadeComercial;
    }

    public void setPrioridadeComercial(String prioridadeComercial) {
        this.prioridadeComercial = prioridadeComercial;
    }

    public String getJustificativa() {
        return justificativa;
    }

    public void setJustificativa(String justificativa) {
        this.justificativa = justificativa;
    }

    public List<String> getEvidencias() {
        return evidencias;
    }

    public void setEvidencias(List<String> evidencias) {
        this.evidencias = evidencias;
    }
}