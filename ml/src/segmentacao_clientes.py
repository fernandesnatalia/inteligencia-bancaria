from pathlib import Path

import joblib
import numpy as np
import pandas as pd


PASTA_MODELOS = Path(__file__).resolve().parents[1] / "models"


def carregar_modelo():
    modelo = joblib.load(
        PASTA_MODELOS / "modelo_segmentacao.joblib"
    )

    parametros = joblib.load(
        PASTA_MODELOS / "parametros_segmentacao.joblib"
    )

    if modelo.n_features_in_ != len(parametros["features"]):
        raise ValueError(
            "Quantidade de features incompatível com o modelo."
        )

    if list(parametros["imputador"].feature_names_in_) != parametros["features"]:
        raise ValueError(
            "Ordem das features incompatível com o treinamento."
        )

    if set(parametros["segmentos"]) != set(range(modelo.n_clusters)):
        raise ValueError(
            "Correspondência entre clusters e segmentos inválida."
        )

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
            raise ValueError(
                f"Indicador inválido: {feature}"
            )

    dados = pd.DataFrame([indicadores], columns=features)

    dados = dados.replace([np.inf, -np.inf], np.nan)

    if dados.isna().all(axis=1).any():
        raise ValueError(
            "Indicadores insuficientes para segmentação."
        )

    dados_tratados = parametros["imputador"].transform(dados)

    dados_padronizados = parametros["scaler"].transform(
        dados_tratados
    )

    return dados_padronizados


def classificar_cliente(indicadores, modelo, parametros):
    dados_padronizados = preprocessar_indicadores(
        indicadores,
        parametros
    )

    cluster = int(modelo.predict(dados_padronizados)[0])

    return {
        "cluster": cluster,
        "segmento": parametros["segmentos"][cluster],
        "versao_modelo": parametros["versao_modelo"]
    }