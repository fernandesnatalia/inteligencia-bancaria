package br.com.inteligencia.model;

public enum PerfilAcesso {
    ADMINISTRADOR,
    ANALISTA_DE_RISCOS,
    ANALISTA_DE_NEGOCIOS,
    GESTOR_ESTRATEGICO;

    public String autoridade() {
        return "ROLE_" + name();
    }
}
