package br.com.inteligencia.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "clientes")
public class Cliente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long idCliente;

    @Column(nullable = false)
    private String nome;

    @Column(nullable = false)
    private Integer idade;

    @Column(nullable = false)
    private boolean openFinance;

    @Column(nullable = false)
    private boolean possuiInvestimentos;

    public Long getId() {
        return id;
    }

    public Long getIdCliente() {
        return idCliente;
    }

    public void setIdCliente(Long idCliente) {
        this.idCliente = idCliente;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public Integer getIdade() {
        return idade;
    }

    public void setIdade(Integer idade) {
        this.idade = idade;
    }

    public boolean isOpenFinance() {
        return openFinance;
    }

    public void setOpenFinance(boolean openFinance) {
        this.openFinance = openFinance;
    }

    public boolean isPossuiInvestimentos() {
        return possuiInvestimentos;
    }

    public void setPossuiInvestimentos(boolean possuiInvestimentos) {
        this.possuiInvestimentos = possuiInvestimentos;
    }
}