package br.com.inteligencia.kriterion;

import java.math.BigDecimal;

public final class ParametrosKriterion {

    private ParametrosKriterion() {
    }

    public static final BigDecimal LIMIAR_FRAUDE = new BigDecimal("0.5");

    public static final BigDecimal REDUCAO_ENTRADAS = new BigDecimal("-20");
    public static final BigDecimal CRESCIMENTO_DESPESAS = new BigDecimal("20");
    public static final BigDecimal COMPROMETIMENTO_ENTRADAS = new BigDecimal("100");
    public static final BigDecimal COMPROMETIMENTO_PARCELAS = new BigDecimal("30");
    public static final BigDecimal INSTABILIDADE_FINANCEIRA = new BigDecimal("100");

    public static final BigDecimal CENTRALIZACAO_BANCARIA = new BigDecimal("50");
    public static final BigDecimal CRESCIMENTO_ENTRADAS = new BigDecimal("20");
    public static final BigDecimal CAPACIDADE_POUPANCA = new BigDecimal("20");

    public static final BigDecimal TOLERANCIA_DISTRIBUICAO = new BigDecimal("0.10");

    public static final int PERIODO_FINANCEIRO = 30;
    public static final int PERIODO_INSTABILIDADE = 90;
    public static final int HORIZONTE_PREVISAO = 30;

    public static final int CRITERIOS_RISCO_ALTO = 3;
    public static final int OPORTUNIDADES_PRIORIDADE_ALTA = 2;
}