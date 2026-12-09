"""Servico FastAPI do processamento analitico do Noelumen."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any, Literal

import pandas as pd
from fastapi import Body, FastAPI
from pydantic import BaseModel, ConfigDict, Field, alias_generators

from indicadores_financeiros import calcular_variacoes
from processamento_dados import preparar_natureza_economica
from detector_fraudes import avaliar_transacao


class ModeloCamelCase(BaseModel):
    """Mantem o contrato JSON utilizado pelos adapters Java."""

    model_config = ConfigDict(
        alias_generator=alias_generators.to_camel,
        populate_by_name=True,
    )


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
    periodo_dias: Literal[30, 90, 180]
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


class FraudeResponse(ModeloCamelCase):
    transacao_id: int | None = None
    suspeita: bool | None = None
    score: float | None = None
    versao_modelo: str
    status: Literal["PROCESSADO", "NAO_AVALIADO"]
    motivo: str | None = None


app = FastAPI(
    title="Phronesis - Noelumen",
    description="Serviço analítico e inferência de fraude do Sagacitas.",
    version="1.0.0",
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


@app.get("/health", tags=["operacao"])
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post(
    "/fraudes/prever",
    response_model=FraudeResponse,
    response_model_by_alias=True,
    tags=["fraudes"],
)
def prever_fraude_endpoint(requisicao: dict[str, Any] = Body(...)) -> FraudeResponse:
    """Avalia transações compatíveis; entradas incompatíveis ficam sem score."""
    nomes_java = {
        "transacaoId": "transacao_id",
        "dataHora": "data_hora",
        "idadeCliente": "idade_cliente",
        "tipoConta": "tipo_conta",
        "tipoTransacao": "tipo_transacao",
        "destinoNovo": "destino_novo",
        "idadeContaDestinoDias": "idade_conta_destino_dias",
        "transacoes24h": "transacoes_24h",
        "saldoAntes": "saldo_antes",
        "saldoDepois": "saldo_depois",
    }
    transacao = {nomes_java.get(chave, chave): valor for chave, valor in requisicao.items()}
    resultado = avaliar_transacao(transacao)
    return FraudeResponse(
        transacao_id=resultado["transacao_id"],
        suspeita=resultado["suspeita"],
        score=resultado["score"],
        versao_modelo=resultado["versao_modelo"],
        status=resultado["status"],
        motivo=resultado["motivo"],
    )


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

    inicio_necessario = (
        requisicao.data_referencia
        - timedelta(days=2 * requisicao.periodo_dias - 1)
    )
    if (
        requisicao.inicio_historico_disponivel is None
        or requisicao.fim_historico_disponivel is None
        or requisicao.inicio_historico_disponivel > inicio_necessario
        or requisicao.fim_historico_disponivel < requisicao.data_referencia
    ):
        return _resposta_indisponivel(requisicao)

    preparado = _preparar_transacoes(requisicao)
    resultado = calcular_variacoes(
        preparado,
        pd.Timestamp(requisicao.data_referencia),
        requisicao.periodo_dias,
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
