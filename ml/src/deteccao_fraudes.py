"""Detecção de suspeitas de fraude do Sagacitas."""

from pathlib import Path

import joblib
import numpy as np
import pandas as pd


PASTA_MODELOS = Path(__file__).resolve().parents[1] / "models"

ATRIBUTOS_OBRIGATORIOS = [
    "data_hora",
    "idade_cliente",
    "tipo_conta",
    "tipo_transacao",
    "modalidade",
    "categoria",
    "valor",
    "saldo_antes",
    "destino_novo",
    "idade_conta_destino_dias",
    "transacoes_24h"
]

ATRIBUTOS_CATEGORICOS = [
    "tipo_conta",
    "tipo_transacao",
    "modalidade",
    "categoria",
    "destino_novo"
]

COMBINACOES_TRANSACIONAIS = {
    ("deposito", "nao_se_aplica"),
    ("saque", "nao_se_aplica"),
    ("transferencia", "pix"),
    ("transferencia", "ted")
}

NORMALIZACAO_TIPO_TRANSACAO = {
    "Transferencia": "transferencia",
    "TRANSFERENCIA": "transferencia",
    "transferência": "transferencia"
}


def carregar_modelo():
    modelo = joblib.load(PASTA_MODELOS / "modelo_fraude_retreinado.joblib")

    parametros = joblib.load(PASTA_MODELOS / "parametros_fraude.joblib")

    if list(modelo.feature_names_in_) != list(parametros["colunas"]):
        raise ValueError("As features do modelo são incompatíveis com os parâmetros.")

    return modelo, parametros


def validar_transacao(transacao: dict, parametros: dict):
    atributos_ausentes = [
        atributo
        for atributo in ATRIBUTOS_OBRIGATORIOS
        if atributo not in transacao
    ]

    if atributos_ausentes:
        return f"Atributos ausentes: {atributos_ausentes}"

    dados = transacao.copy()

    dados["tipo_transacao"] = NORMALIZACAO_TIPO_TRANSACAO.get(
        dados["tipo_transacao"], dados["tipo_transacao"]
    )

    if pd.isna(dados["categoria"]):
        dados["categoria"] = "nao_informada"

    dominios_categoricos = {
        atributo: {
            coluna[len(atributo) + 1:]
            for coluna in parametros["colunas"]
            if coluna.startswith(f"{atributo}_")
        }
        for atributo in ATRIBUTOS_CATEGORICOS
    }

    for atributo, dominio in dominios_categoricos.items():
        if dados[atributo] not in dominio:
            return f"Valor incompatível: {atributo}"

    combinacao = (
        dados["tipo_transacao"],
        dados["modalidade"]
    )

    if combinacao not in COMBINACOES_TRANSACIONAIS:
        return "Combinação transacional incompatível"

    atributos_numericos = [
        "idade_cliente",
        "valor",
        "saldo_antes",
        "idade_conta_destino_dias",
        "transacoes_24h"
    ]

    atributos_imputaveis = [
        "idade_cliente",
        "idade_conta_destino_dias"
    ]

    for atributo in atributos_numericos:
        valor = dados[atributo]

        if pd.isna(valor):
            if atributo in atributos_imputaveis:
                continue

            return f"Valor ausente: {atributo}"

        if not isinstance(valor, (int, float, np.integer, np.floating)):
            return f"Valor não numérico: {atributo}"

        if not np.isfinite(valor):
            return f"Valor não finito: {atributo}"

    if dados["valor"] <= 0:
        return "Valor da transação inválido"

    if dados["saldo_antes"] == 0:
        return "Saldo anterior igual a zero"

    if pd.isna(pd.to_datetime(dados["data_hora"], errors="coerce")):
        return "Data da transação inválida"

    return None


def preprocessar_transacoes(
        frame: pd.DataFrame,
        parametros: dict
) -> pd.DataFrame:

    dados = frame[ATRIBUTOS_OBRIGATORIOS].copy()

    dados["categoria"] = dados["categoria"].fillna("nao_informada")

    dados["idade_conta_destino_dias"] = (dados["idade_conta_destino_dias"].fillna(-1))

    dados["tipo_transacao"] = dados["tipo_transacao"].replace(NORMALIZACAO_TIPO_TRANSACAO)

    mascara_idade_invalida = (
            (dados["idade_cliente"] <= 0)
            | (dados["idade_cliente"] > 120)
    )

    dados.loc[mascara_idade_invalida, "idade_cliente"] = np.nan

    dados["idade_cliente"] = dados["idade_cliente"].fillna(
        parametros["mediana_idade"]
    )

    mascara_transacoes_invalidas = dados["transacoes_24h"] < 0

    dados.loc[
        mascara_transacoes_invalidas, "transacoes_24h"
    ] = parametros["mediana_transacoes"]

    datas = pd.to_datetime(dados["data_hora"])

    dados["hora"] = datas.dt.hour
    dados["dia_semana"] = datas.dt.day_of_week

    dados["prop_saldo"] = (dados["valor"] / dados["saldo_antes"])

    dados = dados.drop(columns=["data_hora"])

    features = pd.get_dummies(dados, dtype=int)

    return features.reindex(
        columns=parametros["colunas"],
        fill_value=0
    )


def prever(transacao: dict, modelo, parametros: dict) -> dict:
    features = preprocessar_transacoes(
        pd.DataFrame([transacao]),
        parametros
    )

    probabilidade = float(modelo.predict_proba(features)[0, 1])

    return {
        "suspeita": probabilidade >= parametros["limiar"],
        "probabilidade": probabilidade
    }


def avaliar_transacao(
        transacao: dict,
        modelo,
        parametros: dict
) -> dict:

    motivo = validar_transacao(transacao, parametros)

    if motivo is not None:
        return {
            "status": "NAO_AVALIADA",
            "suspeita": None,
            "probabilidade": None,
            "motivo": motivo
        }

    resultado = prever(transacao, modelo, parametros)

    return {
        "status": "AVALIADA",
        "suspeita": resultado["suspeita"],
        "probabilidade": resultado["probabilidade"],
        "motivo": None
    }