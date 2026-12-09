"""Pré-processamento e inferência reutilizáveis do detector Sagacitas."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Any
import unicodedata

import joblib
import numpy as np
import pandas as pd


PASTA_MODELOS = Path(__file__).resolve().parents[1] / "models"
ATRIBUTOS_OBRIGATORIOS = (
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
    "transacoes_24h",
)
COLUNAS_EXCLUIDAS = (
    "transacao_id",
    "id_transacao",
    "conta_origem",
    "conta_destino",
    "data_hora",
    "saldo_depois",
    "suspeita",
)
ATRIBUTOS_CATEGORICOS = (
    "tipo_conta",
    "tipo_transacao",
    "modalidade",
    "categoria",
    "destino_novo",
)


@lru_cache(maxsize=1)
def carregar_artefatos() -> tuple[Any, dict[str, Any]]:
    """Carrega uma única vez o modelo definitivo e seus parâmetros persistidos."""
    modelo = joblib.load(PASTA_MODELOS / "modelo_fraude_retreinado.joblib")
    parametros = joblib.load(PASTA_MODELOS / "parametros_fraude.joblib")
    colunas = parametros["colunas"]
    if list(modelo.feature_names_in_) != list(colunas):
        raise ValueError("As features do modelo não correspondem aos parâmetros.")
    return modelo, parametros


def _normalizar_texto(valor: Any) -> Any:
    if not isinstance(valor, str):
        return valor
    texto = "".join(
        caractere
        for caractere in unicodedata.normalize("NFKD", valor.strip().lower())
        if not unicodedata.combining(caractere)
    )
    return {
        "transferencia": "transferencia",
        "deposito": "deposito",
    }.get(texto, texto)


def _numero_finito(valor: Any, atributo: str) -> float | None:
    if valor is None or pd.isna(valor):
        return None
    if isinstance(valor, bool) or not isinstance(valor, (int, float, np.number)):
        raise ValueError(f"Valor não numérico: {atributo}")
    numero = float(valor)
    if not np.isfinite(numero):
        raise ValueError(f"Valor não finito: {atributo}")
    return numero


def validar_transacao(transacao: dict[str, Any], parametros: dict[str, Any]) -> str | None:
    """Retorna o motivo de não avaliação, ou None se a entrada for compatível."""
    ausentes = [atributo for atributo in ATRIBUTOS_OBRIGATORIOS if atributo not in transacao]
    if ausentes:
        return f"Atributos ausentes ou nulos: {ausentes}"

    dados = dict(transacao)
    for atributo in ATRIBUTOS_CATEGORICOS:
        dados[atributo] = _normalizar_texto(dados[atributo])
    if dados["categoria"] is None or (
        isinstance(dados["categoria"], (float, np.floating))
        and pd.isna(dados["categoria"])
    ):
        dados["categoria"] = "nao_informada"
    if dados["idade_conta_destino_dias"] is None:
        dados["idade_conta_destino_dias"] = -1

    for atributo in ATRIBUTOS_CATEGORICOS:
        permitido = parametros["dominios_categoricos"].get(atributo, [])
        if dados[atributo] not in permitido:
            return f"Valor incompatível: {atributo}"

    combinacao = [dados["tipo_transacao"], dados["modalidade"]]
    if combinacao not in parametros["combinacoes_transacionais"]:
        return "Combinação transacional incompatível"

    if dados["transacoes_24h"] is None:
        return "Valor ausente: transacoes_24h"

    numericos = (
        "idade_cliente", "valor", "saldo_antes",
        "idade_conta_destino_dias", "transacoes_24h",
    )
    try:
        for atributo in numericos:
            _numero_finito(dados[atributo], atributo)
    except (TypeError, ValueError) as erro:
        return str(erro)

    valor = _numero_finito(dados["valor"], "valor")
    saldo = _numero_finito(dados["saldo_antes"], "saldo_antes")
    if valor is None or valor <= 0:
        return "Valor da transação inválido"
    if saldo is None:
        return "Valor ausente: saldo_antes"
    if saldo == 0:
        return "Saldo anterior igual a zero"
    if pd.isna(pd.to_datetime(dados["data_hora"], errors="coerce")):
        return "Data da transação inválida"
    return None


def preprocessar_transacoes(
    transacoes: pd.DataFrame, parametros: dict[str, Any]
) -> pd.DataFrame:
    """Replica as imputações, features derivadas e ordem do Notebook 05."""
    dados = transacoes.copy()
    dados["categoria"] = dados["categoria"].fillna("nao_informada")
    dados["idade_conta_destino_dias"] = dados["idade_conta_destino_dias"].fillna(-1)

    for atributo in ATRIBUTOS_CATEGORICOS:
        dados[atributo] = dados[atributo].map(_normalizar_texto)

    idade = pd.to_numeric(dados["idade_cliente"], errors="coerce")
    idade = idade.mask((idade <= 0) | (idade > 120))
    dados["idade_cliente"] = idade.fillna(parametros["mediana_idade"])

    qtd = pd.to_numeric(dados["transacoes_24h"], errors="coerce")
    qtd = qtd.mask(qtd < 0, parametros["mediana_transacoes"])
    dados["transacoes_24h"] = qtd

    datas = pd.to_datetime(dados["data_hora"], errors="raise")
    dados["hora"] = datas.dt.hour
    dados["dia_semana"] = datas.dt.dayofweek
    dados["prop_saldo"] = dados["valor"] / dados["saldo_antes"]
    dados = dados.drop(columns=list(COLUNAS_EXCLUIDAS), errors="ignore")
    codificadas = pd.get_dummies(dados, dtype=int)
    return codificadas.reindex(columns=parametros["colunas"], fill_value=0)


def avaliar_transacao(transacao: dict[str, Any]) -> dict[str, Any]:
    """Retorna score e classe, ou status/motivo sem pontuar entradas inválidas."""
    modelo, parametros = carregar_artefatos()
    motivo = validar_transacao(transacao, parametros)
    resultado = {
        "transacao_id": transacao.get("transacao_id", transacao.get("id_transacao")),
        "suspeita": None,
        "score": None,
        "versao_modelo": parametros["versao_modelo"],
        "status": "NAO_AVALIADO",
        "motivo": motivo,
    }
    if motivo:
        return resultado

    dados = {nome: transacao[nome] for nome in ATRIBUTOS_OBRIGATORIOS}
    features = preprocessar_transacoes(pd.DataFrame([dados]), parametros)
    probabilidades = modelo.predict_proba(features)[0]
    posicao_positiva = list(modelo.classes_).index(1)
    score = float(probabilidades[posicao_positiva])
    resultado.update(
        suspeita=score >= float(parametros["limiar"]),
        score=score,
        status="PROCESSADO",
        motivo=None,
    )
    return resultado
