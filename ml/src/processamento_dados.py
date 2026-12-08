"""Transformacoes reutilizaveis do processamento analitico do Noelumen."""

from __future__ import annotations

import pandas as pd


CATEGORIAS_RECEITA = {"salario", "faturamento", "rendimentos"}
CATEGORIAS_DESPESA = {
    "mercado",
    "contas",
    "familia",
    "saude",
    "transporte",
    "lazer",
    "educacao",
    "parcelas",
}


def classificar_natureza(row: pd.Series) -> str:
    """Classifica a natureza economica conforme as regras do Fluxo 1."""
    if row["transferencia_propria"] == 1:
        return "TRANSFERENCIA_PROPRIA"
    if row["tipo_transacao"] == "aporte" or (
        row["categoria"] == "investimento" and row["direcao"] == "SAIDA"
    ):
        return "APORTE_INVESTIMENTO"
    if row["tipo_transacao"] == "resgate" or (
        row["categoria"] == "investimento" and row["direcao"] == "ENTRADA"
    ):
        return "RESGATE_INVESTIMENTO"
    if (
        row["direcao"] == "ENTRADA"
        and row["tipo_transacao"] in {"transferencia", "deposito"}
        and row["categoria"] in CATEGORIAS_RECEITA
    ):
        return "RECEITA_EFETIVA"
    if (
        row["direcao"] == "SAIDA"
        and row["tipo_transacao"] in {"transferencia", "pagamento"}
        and row["categoria"] in CATEGORIAS_DESPESA
    ):
        return "DESPESA_EFETIVA"
    return "NAO_CLASSIFICADA"


def preparar_natureza_economica(frame: pd.DataFrame) -> pd.DataFrame:
    """Disponibiliza as colunas economicas utilizadas nos indicadores."""
    preparado = frame.copy()
    preparado["data_hora"] = pd.to_datetime(preparado["data_hora"], errors="coerce")
    for coluna in ("tipo_transacao", "categoria"):
        preparado[coluna] = preparado[coluna].astype("string").str.strip().str.lower()
    preparado["tipo_transacao"] = preparado["tipo_transacao"].replace({
        "transferência": "transferencia",
        "depósito": "deposito",
    })
    preparado["categoria"] = preparado["categoria"].replace({
        "família": "familia",
        "saúde": "saude",
        "educação": "educacao",
    })
    preparado["instituicao"] = (
        preparado["instituicao"].astype("string").str.strip().str.upper()
    )
    preparado["direcao"] = preparado["direcao"].astype("string").str.strip().str.upper()
    preparado["natureza_economica"] = preparado.apply(classificar_natureza, axis=1)
    preparado["eh_receita_efetiva"] = preparado["natureza_economica"].eq(
        "RECEITA_EFETIVA"
    )
    preparado["eh_despesa_efetiva"] = preparado["natureza_economica"].eq(
        "DESPESA_EFETIVA"
    )
    preparado["periodo_mes"] = preparado["data_hora"].dt.to_period("M").astype(str)
    return preparado
