from pathlib import Path

import joblib
import numpy as np
import pandas as pd


PASTA_MODELOS = Path(__file__).resolve().parents[1] / "models"


def carregar_modelo():
    modelo = joblib.load(PASTA_MODELOS / "modelo_previsao.joblib")

    parametros = joblib.load(PASTA_MODELOS / "parametros_previsao.joblib")

    if modelo.n_features_in_ != len(parametros["features"]):
        raise ValueError("Quantidade de features incompatível com o modelo.")

    if list(parametros["imputador"].feature_names_in_) != parametros["features"]:
        raise ValueError("Ordem das features incompatível com o treinamento.")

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

    dados = pd.DataFrame([indicadores], columns=features)

    dados = dados.replace([np.inf, -np.inf], np.nan)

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