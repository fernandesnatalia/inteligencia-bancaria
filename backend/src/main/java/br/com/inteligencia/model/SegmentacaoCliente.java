package br.com.inteligencia.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "segmentacoes_clientes",
        uniqueConstraints = @UniqueConstraint(
                columnNames = {"cliente_id", "data_referencia", "periodo_dias", "origem_dados"}))
public class SegmentacaoCliente extends ResultadoAnalitico {

    private Integer cluster;

    private String segmento;

    public Integer getCluster() {
        return cluster;
    }

    public void setCluster(Integer cluster) {
        this.cluster = cluster;
    }

    public String getSegmento() {
        return segmento;
    }

    public void setSegmento(String segmento) {
        this.segmento = segmento;
    }
}