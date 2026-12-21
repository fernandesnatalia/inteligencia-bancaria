"""Serviço FastAPI do processamento analítico do Sôreon."""

from __future__ import annotations

import logging

from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta
from typing import Literal

import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field, alias_generators, model_validator

from deteccao_fraudes import avaliar_transacao
from deteccao_fraudes import carregar_modelo as carregar_modelo_fraude
from indicadores_financeiros import calcular_indicadores, calcular_variacoes
from processamento_dados import preparar_natureza_economica
from previsao_financeira import prever_resultado_financeiro
from previsao_financeira import carregar_modelo as carregar_modelo_previsao
from segmentacao_clientes import classificar_cliente
from segmentacao_clientes import carregar_modelo as carregar_modelo_segmentacao


class ModeloCamelCase(BaseModel):
    """Mantem o contrato JSON utilizado pelos adapters Java."""

    model_config = ConfigDict(
        alias_generator=alias_generators.to_camel,
        populate_by_name=True,
    )


class FraudeRequest(ModeloCamelCase):
    transacao_id: int = Field(gt=0)
    data_hora: datetime
    idade_cliente: int | None
    tipo_conta: str = Field(min_length=1)
    tipo_transacao: str = Field(min_length=1)
    modalidade: str = Field(min_length=1)
    categoria: str | None
    valor: float = Field(gt=0, allow_inf_nan=False)
    saldo_antes: float = Field(allow_inf_nan=False)
    saldo_depois: float = Field(allow_inf_nan=False)
    destino_novo: str = Field(min_length=1)
    idade_conta_destino_dias: int | None
    transacoes_24h: int = Field(alias="transacoes24h")


class FraudeResponse(ModeloCamelCase):
    transacao_id: int
    status: Literal["AVALIADA", "NAO_AVALIADA"]
    suspeita: bool | None
    score: float | None = Field(ge=0, le=1)
    motivo: str | None
    versao_modelo: str


class TransacaoIndicadoresRequest(ModeloCamelCase):
    id_transacao: int | None = None
    instituicao: str = Field(min_length=1)
    numero_conta: str = Field(min_length=1)
    data_hora: datetime
    categoria: str = Field(min_length=1)
    tipo_transacao: str = Field(min_length=1)
    direcao: Literal["ENTRADA", "SAIDA"]
    valor: float = Field(ge=0, allow_inf_nan=False)
    saldo_antes: float = Field(allow_inf_nan=False)
    saldo_depois: float = Field(allow_inf_nan=False)
    transferencia_propria: bool


class IndicadoresRequest(ModeloCamelCase):
    cliente_id: int = Field(alias="clienteId", gt=0)
    data_referencia: date
    periodo_dias: Literal[0, 30, 90, 180]
    inicio_historico_disponivel: date | None = None
    fim_historico_disponivel: date | None = None
    transacoes: list[TransacaoIndicadoresRequest] = Field(default_factory=list)


class IndicadoresResponse(ModeloCamelCase):
    cliente_id: int = Field(alias="clienteId")
    data_referencia: date
    periodo_dias: int
    entradas: float | None = None
    saidas: float | None = None
    resultado_financeiro: float | None = None
    saldo_consolidado: float | None = None
    saldo_medio: float | None = None
    comprometimento_entradas: float | None = None
    variacao_entradas: float | None = None
    variacao_saidas: float | None = None
    capacidade_poupanca: float | None = None
    ticket_medio: float | None = None
    frequencia_transacional: int | None = None
    distribuicao_despesas: dict[str, float] | None = None
    distribuicao_recursos_instituicao: dict[str, float] | None = None
    frequencia_recebimentos_recorrentes: float | None = None
    coeficiente_variacao_recebimentos: float | None = None
    total_pagamentos_parcelas: float | None = None
    comprometimento_parcelas: float | None = None


class IndicadoresSegmentacaoRequest(ModeloCamelCase):
    entradas: float | None = Field(ge=0, allow_inf_nan=False)
    saidas: float | None = Field(ge=0, allow_inf_nan=False)
    saldo_consolidado: float | None = Field(allow_inf_nan=False)
    ticket_medio: float | None = Field(ge=0, allow_inf_nan=False)
    frequencia_transacional: int | None = Field(ge=0)

    @model_validator(mode="after")
    def validar_indicadores(self):
        if all(
                valor is None
                for valor in self.model_dump().values()
        ):
            raise ValueError("Indicadores insuficientes para segmentação.")

        return self


class SegmentoRequest(ModeloCamelCase):
    cliente_id: int = Field(gt=0)
    data_referencia: date
    periodo_dias: Literal[90]
    indicadores: IndicadoresSegmentacaoRequest


class SegmentoResponse(ModeloCamelCase):
    cliente_id: int
    data_referencia: date
    periodo_dias: int
    cluster: int = Field(ge=0)
    segmento: str
    versao_modelo: str


class IndicadoresPrevisaoRequest(ModeloCamelCase):
    entradas: float | None = Field(ge=0, allow_inf_nan=False, strict=True)
    saidas: float | None = Field(ge=0, allow_inf_nan=False, strict=True)
    resultado_financeiro: float | None = Field(allow_inf_nan=False, strict=True)
    saldo_consolidado: float | None = Field(allow_inf_nan=False, strict=True)
    saldo_medio: float | None = Field(allow_inf_nan=False, strict=True)
    ticket_medio: float | None = Field(ge=0, allow_inf_nan=False, strict=True)
    frequencia_transacional: int | None = Field(ge=0, strict=True)

    @model_validator(mode="after")
    def validar_indicadores(self):
        if all(
                valor is None
                for valor in self.model_dump().values()
        ):
            raise ValueError("Indicadores insuficientes para previsão.")

        if all(
                valor is not None
                for valor in [
                    self.entradas,
                    self.saidas,
                    self.resultado_financeiro
                ]
        ):
            diferenca = abs(
                self.entradas
                - self.saidas
                - self.resultado_financeiro
            )

            if diferenca > 0.01:
                raise ValueError("Resultado financeiro incompatível com entradas e saídas.")

        return self


class PrevisaoRequest(ModeloCamelCase):
    cliente_id: int = Field(gt=0, strict=True)
    data_referencia: date
    periodo_dias: Literal[30]
    indicadores: IndicadoresPrevisaoRequest


class PrevisaoResponse(ModeloCamelCase):
    cliente_id: int
    data_referencia: date
    horizonte_dias: int
    resultado_financeiro_previsto: float = Field(allow_inf_nan=False)
    versao_modelo: str


logger = logging.getLogger(__name__)

VERSAO_MODELO_FRAUDE = "fraude-retreinado-v1"


@asynccontextmanager
async def lifespan(app: FastAPI):
    modelo_fraude, parametros_fraude = carregar_modelo_fraude()

    app.state.modelo_fraude = modelo_fraude
    app.state.parametros_fraude = parametros_fraude

    logger.info(
        "Modelo de fraude carregado: %s",
        VERSAO_MODELO_FRAUDE
    )

    modelo_segmentacao, parametros_segmentacao = (carregar_modelo_segmentacao())

    app.state.modelo_segmentacao = modelo_segmentacao
    app.state.parametros_segmentacao = parametros_segmentacao

    logger.info(
        "Modelo de segmentação carregado: %s",
        parametros_segmentacao["versao_modelo"]
    )

    modelo_previsao, parametros_previsao = (carregar_modelo_previsao())

    app.state.modelo_previsao = modelo_previsao
    app.state.parametros_previsao = parametros_previsao

    logger.info(
        "Modelo de previsão carregado: %s",
        parametros_previsao["versao_modelo"]
    )

    yield


app = FastAPI(
    title="Sôreon - Processamento Analítico",
    description="Serviço de indicadores financeiros e Machine Learning.",
    version="1.0.0",
    lifespan=lifespan,
)


def _numero(valor) -> float | None:
    return None if pd.isna(valor) else float(valor)


def _inteiro(valor) -> int | None:
    return None if pd.isna(valor) else int(valor)


def _distribuicao(valor) -> dict[str, float] | None:
    if not isinstance(valor, dict):
        return None

    return {
        str(chave): float(numero)
        for chave, numero in valor.items()
        if not pd.isna(numero)
    }


def _resposta_indisponivel(requisicao: IndicadoresRequest) -> IndicadoresResponse:
    return IndicadoresResponse(
        cliente_id=requisicao.cliente_id,
        data_referencia=requisicao.data_referencia,
        periodo_dias=requisicao.periodo_dias,
    )


def _preparar_transacoes(requisicao: IndicadoresRequest) -> pd.DataFrame:
    registros = [
        {
            "id_cliente": requisicao.cliente_id,
            "instituicao": transacao.instituicao,
            "numero_conta": transacao.numero_conta,
            "data_hora": transacao.data_hora,
            "categoria": transacao.categoria,
            "tipo_transacao": transacao.tipo_transacao,
            "direcao": transacao.direcao,
            "valor": transacao.valor,
            "saldo_antes": transacao.saldo_antes,
            "saldo_depois": transacao.saldo_depois,
            "transferencia_propria": int(transacao.transferencia_propria),
        }
        for transacao in requisicao.transacoes
    ]

    return preparar_natureza_economica(pd.DataFrame(registros))


def _prever_fraude(requisicao: FraudeRequest) -> FraudeResponse:
    resultado = avaliar_transacao(
        requisicao.model_dump(),
        app.state.modelo_fraude,
        app.state.parametros_fraude
    )

    return FraudeResponse(
        transacao_id=requisicao.transacao_id,
        status=resultado["status"],
        suspeita=resultado["suspeita"],
        score=resultado["probabilidade"],
        motivo=resultado["motivo"],
        versao_modelo=VERSAO_MODELO_FRAUDE
    )


def _classificar_segmento(requisicao: SegmentoRequest) -> SegmentoResponse:
    resultado = classificar_cliente(
        requisicao.indicadores.model_dump(),
        app.state.modelo_segmentacao,
        app.state.parametros_segmentacao
    )

    return SegmentoResponse(
        cliente_id=requisicao.cliente_id,
        data_referencia=requisicao.data_referencia,
        periodo_dias=requisicao.periodo_dias,
        cluster=resultado["cluster"],
        segmento=resultado["segmento"],
        versao_modelo=resultado["versao_modelo"]
    )


def _prever_resultado(requisicao: PrevisaoRequest) -> PrevisaoResponse:
    resultado = prever_resultado_financeiro(
        requisicao.indicadores.model_dump(),
        app.state.modelo_previsao,
        app.state.parametros_previsao
    )

    return PrevisaoResponse(
        cliente_id=requisicao.cliente_id,
        data_referencia=requisicao.data_referencia,
        horizonte_dias=resultado["horizonte_dias"],
        resultado_financeiro_previsto=resultado["resultado_financeiro_previsto"],
        versao_modelo=resultado["versao_modelo"]
    )


@app.get("/health", tags=["operacao"])
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post(
    "/indicadores/calcular",
    response_model=IndicadoresResponse,
    response_model_by_alias=True,
    tags=["indicadores"],
)
def calcular_indicadores_endpoint(
        requisicao: IndicadoresRequest,
) -> IndicadoresResponse:
    """Calcula um cliente; o Java envia somente transacoes autorizadas."""
    if not requisicao.transacoes:
        return _resposta_indisponivel(requisicao)

    if (
            requisicao.inicio_historico_disponivel is None
            or requisicao.fim_historico_disponivel is None
            or requisicao.inicio_historico_disponivel > requisicao.data_referencia
            or requisicao.fim_historico_disponivel < requisicao.data_referencia
    ):
        return _resposta_indisponivel(requisicao)

    referencia = requisicao.data_referencia
    periodo = requisicao.periodo_dias

    if periodo > 0:
        inicio_periodo = referencia - timedelta(days=periodo - 1)

        if requisicao.inicio_historico_disponivel > inicio_periodo:
            return _resposta_indisponivel(requisicao)

    preparado = _preparar_transacoes(requisicao)

    if (
            periodo > 0
            and requisicao.inicio_historico_disponivel
            > referencia - timedelta(days=2 * periodo - 1)
    ):
        resultado = calcular_indicadores(
            preparado,
            pd.Timestamp(referencia),
            periodo,
        )

        resultado["variacao_entradas"] = None
        resultado["variacao_saidas"] = None
    else:
        resultado = calcular_variacoes(
            preparado,
            pd.Timestamp(referencia),
            periodo,
        )

    if resultado.empty:
        return _resposta_indisponivel(requisicao)

    registro = resultado.iloc[0]

    return IndicadoresResponse(
        cliente_id=requisicao.cliente_id,
        data_referencia=requisicao.data_referencia,
        periodo_dias=requisicao.periodo_dias,
        entradas=_numero(registro["entradas"]),
        saidas=_numero(registro["saidas"]),
        resultado_financeiro=_numero(registro["resultado_financeiro"]),
        saldo_consolidado=_numero(registro["saldo_consolidado"]),
        saldo_medio=_numero(registro["saldo_medio"]),
        comprometimento_entradas=_numero(registro["comprometimento_entradas"]),
        variacao_entradas=_numero(registro["variacao_entradas"]),
        variacao_saidas=_numero(registro["variacao_saidas"]),
        capacidade_poupanca=_numero(registro["capacidade_poupanca"]),
        ticket_medio=_numero(registro["ticket_medio"]),
        frequencia_transacional=_inteiro(registro["frequencia_transacional"]),
        distribuicao_despesas=_distribuicao(registro["distribuicao_despesas"]),
        distribuicao_recursos_instituicao=_distribuicao(
            registro["distribuicao_recursos_instituicao"]
        ),
        frequencia_recebimentos_recorrentes=_numero(
            registro["frequencia_recebimentos_recorrentes"]
        ),
        coeficiente_variacao_recebimentos=_numero(
            registro["coeficiente_variacao_recebimentos"]
        ),
        total_pagamentos_parcelas=_numero(registro["total_pagamentos_parcelas"]),
        comprometimento_parcelas=_numero(registro["comprometimento_parcelas"]),
    )


@app.post(
    "/indicadores/calcular/lote",
    response_model=list[IndicadoresResponse],
    response_model_by_alias=True,
    tags=["indicadores"],
)
def calcular_indicadores_lote_endpoint(
        requisicoes: list[IndicadoresRequest],
) -> list[IndicadoresResponse]:
    return [
        calcular_indicadores_endpoint(requisicao)
        for requisicao in requisicoes
    ]


@app.post(
    "/fraudes/prever",
    response_model=FraudeResponse,
    tags=["fraudes"],
)
def prever_fraude_endpoint(
        requisicao: FraudeRequest,
) -> FraudeResponse:
    try:
        return _prever_fraude(requisicao)

    except Exception as erro:
        logger.exception("Falha na inferência de fraude.")

        raise HTTPException(
            status_code=500,
            detail="Não foi possível realizar a classificação de fraude."
        ) from erro


@app.post(
    "/fraudes/prever/lote",
    response_model=list[FraudeResponse],
    tags=["fraudes"],
)
def prever_fraudes_lote_endpoint(
        requisicoes: list[FraudeRequest],
) -> list[FraudeResponse]:
    try:
        return [
            _prever_fraude(requisicao)
            for requisicao in requisicoes
        ]

    except Exception as erro:
        logger.exception("Falha na inferência de fraudes em lote.")

        raise HTTPException(
            status_code=500,
            detail="Não foi possível realizar a classificação em lote."
        ) from erro


@app.post(
    "/segmentos/classificar",
    response_model=SegmentoResponse,
    tags=["segmentacao"],
)
def classificar_segmento_endpoint(
        requisicao: SegmentoRequest,
) -> SegmentoResponse:
    try:
        return _classificar_segmento(requisicao)

    except Exception as erro:
        logger.exception("Falha na inferência de segmentação.")

        raise HTTPException(
            status_code=500,
            detail="Não foi possível realizar a segmentação do cliente."
        ) from erro


@app.post(
    "/segmentos/classificar/lote",
    response_model=list[SegmentoResponse],
    tags=["segmentacao"],
)
def classificar_segmentos_lote_endpoint(
        requisicoes: list[SegmentoRequest],
) -> list[SegmentoResponse]:
    try:
        return [
            _classificar_segmento(requisicao)
            for requisicao in requisicoes
        ]

    except Exception as erro:
        logger.exception("Falha na inferência de segmentação em lote.")

        raise HTTPException(
            status_code=500,
            detail="Não foi possível realizar a segmentação em lote."
        ) from erro


@app.post(
    "/previsoes/calcular",
    response_model=PrevisaoResponse,
    tags=["previsao"],
)
def calcular_previsao_endpoint(
        requisicao: PrevisaoRequest,
) -> PrevisaoResponse:
    try:
        return _prever_resultado(requisicao)

    except Exception as erro:
        logger.exception("Falha na inferência de previsão financeira.")

        raise HTTPException(
            status_code=500,
            detail="Não foi possível realizar a previsão financeira."
        ) from erro


@app.post(
    "/previsoes/calcular/lote",
    response_model=list[PrevisaoResponse],
    tags=["previsao"],
)
def calcular_previsoes_lote_endpoint(
        requisicoes: list[PrevisaoRequest],
) -> list[PrevisaoResponse]:
    try:
        return [
            _prever_resultado(requisicao)
            for requisicao in requisicoes
        ]

    except Exception as erro:
        logger.exception("Falha na inferência de previsão financeira em lote.")

        raise HTTPException(
            status_code=500,
            detail="Não foi possível realizar a previsão financeira em lote."
        ) from erro