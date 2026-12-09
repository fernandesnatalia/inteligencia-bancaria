package br.com.inteligencia.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "registros_auditoria")
public class RegistroAuditoria {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String usuario;

    @Column(nullable = false, length = 10)
    private String operacao;

    @Column(nullable = false, length = 500)
    private String recurso;

    @Column(nullable = false)
    private Integer statusHttp;

    @Column(nullable = false)
    private LocalDateTime dataHora;

    protected RegistroAuditoria() {
    }

    public RegistroAuditoria(String usuario, String operacao, String recurso,
                             Integer statusHttp, LocalDateTime dataHora) {
        this.usuario = usuario;
        this.operacao = operacao;
        this.recurso = recurso;
        this.statusHttp = statusHttp;
        this.dataHora = dataHora;
    }

    public Long getId() {
        return id;
    }

    public String getUsuario() {
        return usuario;
    }

    public String getOperacao() {
        return operacao;
    }

    public String getRecurso() {
        return recurso;
    }

    public Integer getStatusHttp() {
        return statusHttp;
    }

    public LocalDateTime getDataHora() {
        return dataHora;
    }
}
