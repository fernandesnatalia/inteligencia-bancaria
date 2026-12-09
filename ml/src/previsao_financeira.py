from pathlib import Path

import joblib
import numpy as np
import pandas as pd


PASTA_MODELOS = Path(__file__).resolve().parents[1] / "models"

FEATURES_ESPERADAS = [
    "entradas",
    "saidas",
    "resultado_financeiro",
    "saldo_consolidado",
    "saldo_medio",
    "ticket_medio",
    "frequencia_transacional"
]

INDICADORES_NAO_NEGATIVOS = [
    "entradas",
    "saidas",
    "ticket_medio",
    "frequencia_transacional"
]


def validar_artefatos(modelo, parametros):
    if parametros["features"] != FEATURES_ESPERADAS:
        raise ValueError(
            "Features incompatíveis com o modelo de previsão."
        )

    if modelo.n_features_in_ != len(parametros["features"]):
        raise ValueError("Quantidade de features incompatível com o modelo.")

    if list(parametros["imputador"].feature_names_in_) != parametros["features"]:
        raise ValueError("Ordem das features incompatível com o treinamento.")

    if parametros["scaler"].n_features_in_ != len(parametros["features"]):
        raise ValueError("Scaler incompatível com o modelo.")

    if parametros["periodo_dias"] != 30:
        raise ValueError("Período histórico incompatível com o modelo.")

    if parametros["horizonte_dias"] != 30:
        raise ValueError("Horizonte de previsão incompatível com o modelo.")

    if parametros["origem_dados"] != "PAGBANK":
        raise ValueError("Origem dos dados incompatível com o modelo.")

    if parametros["versao_modelo"] != "previsao-v1":
        raise ValueError("Versão do modelo incompatível.")


def carregar_modelo():
    modelo = joblib.load(
        PASTA_MODELOS / "modelo_previsao.joblib"
    )

    parametros = joblib.load(PASTA_MODELOS / "parametros_previsao.joblib")

    validar_artefatos(modelo, parametros)

    return modelo, parametros


def preprocessar_indicadores(indicadores, parametros):
    features = parametros["features"]

    ausentes = [
        feature
        for feature in features
        if feature not in indicadores
    ]

    if ausentes:
        raise ValueError(
            f"Indicadores obrigatórios ausentes: {', '.join(ausentes)}"
        )

    for feature in features:
        valor = indicadores[feature]

        if valor is None:
            continue

        if isinstance(valor, (bool, np.bool_)) or not isinstance(
                valor, (int, float, np.integer, np.floating)
        ):
            raise ValueError(f"Indicador inválido: {feature}")

        if not np.isfinite(valor):
            raise ValueError(f"Indicador não finito: {feature}")

        if feature in INDICADORES_NAO_NEGATIVOS and valor < 0:
            raise ValueError(f"Indicador não pode ser negativo: {feature}")

        if feature == "frequencia_transacional" and not float(valor).is_integer():
            raise ValueError("Frequência transacional deve ser inteira.")

    entradas = indicadores["entradas"]
    saidas = indicadores["saidas"]
    resultado = indicadores["resultado_financeiro"]

    if all(valor is not None for valor in [entradas, saidas, resultado]):
        if not np.isclose(
                entradas - saidas,
                resultado,
                atol=0.01,
                rtol=0
        ):
            raise ValueError("Resultado financeiro incompatível com entradas e saídas.")

    dados = pd.DataFrame([indicadores], columns=features)

    if dados.isna().all(axis=1).any():
        raise ValueError("Indicadores insuficientes para previsão.")

    dados_tratados = parametros["imputador"].transform(dados)

    dados_padronizados = parametros["scaler"].transform(dados_tratados)

    return dados_padronizados


def prever_resultado_financeiro(indicadores, modelo, parametros):
    dados_padronizados = preprocessar_indicadores(
        indicadores,
        parametros
    )

    resultado = float(modelo.predict(dados_padronizados)[0])

    if not np.isfinite(resultado):
        raise ValueError("Resultado financeiro previsto inválido.")

    return {
        "resultado_financeiro_previsto": round(resultado, 4),
        "horizonte_dias": parametros["horizonte_dias"],
        "versao_modelo": parametros["versao_modelo"]
    }