"""Calculo dos indicadores financeiros individuais do Logismos."""

from __future__ import annotations

from collections.abc import Iterable

import numpy as np
import pandas as pd


PERIODOS_VALIDOS = {0, 30, 90, 180}


def _reindex(values: pd.Series, clients: pd.Index) -> pd.Series:
    return values.reindex(clients).astype(float)


def _sum_by_client(
    frame: pd.DataFrame,
    mask: pd.Series,
    name: str,
    clients: pd.Index,
) -> pd.Series:
    values = frame.loc[mask].groupby("id_cliente")["valor"].sum(min_count=1)
    result = _reindex(values, clients)

    clientes_com_dados = clients.isin(frame["id_cliente"].unique())
    result.loc[clientes_com_dados] = result.loc[clientes_com_dados].fillna(0.0)

    return result.rename(name)


def _percentage(numerator: pd.Series, denominator: pd.Series) -> pd.Series:
    valid_denominator = denominator.where(denominator.ne(0))
    return numerator.div(valid_denominator).mul(100)


def _distribution(
    categories: Iterable,
    values: pd.Series,
    total: float,
) -> dict | float:
    if pd.isna(total) or total == 0 or values.empty:
        return np.nan
    return values.groupby(pd.Series(categories, index=values.index)).sum().div(total).mul(100).round(2).to_dict()


def _period_totals(
    frame: pd.DataFrame,
    reference_date: pd.Timestamp,
    period_days: int,
) -> tuple[pd.DataFrame, pd.Index, pd.Series, pd.Series, pd.Series]:
    if period_days == 0:
        start = frame["data_hora"].dt.normalize().min()
    else:
        start = reference_date.normalize() - pd.Timedelta(days=period_days - 1)
    period = frame.loc[
        frame["data_hora"].dt.normalize().between(start, reference_date.normalize())
    ].copy()
    clients = pd.Index(sorted(frame["id_cliente"].unique()), name="id_cliente")
    entries = _sum_by_client(
        period, period["eh_receita_efetiva"], "entradas", clients
    )
    expenses = _sum_by_client(
        period, period["eh_despesa_efetiva"], "saidas", clients
    )
    return period, clients, entries, expenses, entries - expenses


def _balances(
    frame: pd.DataFrame,
    clients: pd.Index,
    reference_date: pd.Timestamp,
    period_days: int,
) -> tuple[pd.Series, pd.Series]:
    reference = reference_date.normalize()
    history = frame.loc[
        frame["data_hora"].dt.normalize().le(reference)
    ].copy()

    empty_consolidated = pd.Series(
        np.nan, index=clients, dtype=float, name="saldo_consolidado"
    )
    empty_average = pd.Series(
        np.nan, index=clients, dtype=float, name="saldo_medio"
    )

    if history.empty:
        return empty_consolidated, empty_average

    if period_days == 0:
        history_start = history["data_hora"].dt.normalize().min()
    else:
        history_start = reference - pd.Timedelta(days=period_days - 1)

    history["_dia"] = history["data_hora"].dt.normalize()
    days = pd.date_range(history_start, reference, freq="D")
    account_keys = ["id_cliente", "instituicao", "numero_conta"]
    daily_accounts = []

    for (client, _, _), account in history.groupby(account_keys, sort=False):
        account = account.sort_values("data_hora")

        before_period = account.loc[account["_dia"].lt(history_start)]
        if before_period.empty:
            initial_balance = account.iloc[0]["saldo_antes"]
        else:
            initial_balance = before_period.iloc[-1]["saldo_depois"]

        daily_balance = pd.Series(initial_balance, index=days, dtype=float)

        movements = (
            account.loc[account["_dia"].between(history_start, reference)]
            .groupby("_dia")["saldo_depois"]
            .last()
        )

        for day, balance in movements.items():
            daily_balance.loc[day:] = balance

        daily_balance.name = client
        daily_accounts.append(daily_balance)

    daily = pd.concat(daily_accounts, axis=1)
    consolidated_by_day = daily.T.groupby(level=0).sum(min_count=1).T

    consolidated = consolidated_by_day.iloc[-1].reindex(clients)
    average = consolidated_by_day.mean(axis=0, skipna=False).reindex(clients)

    return (
        consolidated.rename("saldo_consolidado"),
        average.rename("saldo_medio"),
    )


def _receipt_stability(
    period: pd.DataFrame,
    clients: pd.Index,
    reference_date: pd.Timestamp,
    period_days: int,
) -> tuple[pd.Series, pd.Series]:
    reference = reference_date.normalize()
    if period_days == 0:
        start = period["data_hora"].dt.normalize().min()
    else:
        start = reference - pd.Timedelta(days=period_days - 1)

    months = pd.period_range(
        start.to_period("M"),
        reference.to_period("M"),
        freq="M",
    )

    receipts = period.loc[period["eh_receita_efetiva"]].copy()
    receipts["mes"] = receipts["data_hora"].dt.to_period("M")

    monthly = (
        receipts.groupby(["id_cliente", "mes"])["valor"]
        .sum()
        .unstack("mes")
        .reindex(index=clients, columns=months)
    )

    clientes_com_dados = clients.isin(period["id_cliente"].unique())
    monthly.loc[clientes_com_dados] = monthly.loc[clientes_com_dados].fillna(0.0)

    frequency = (
        monthly.gt(0)
        .sum(axis=1)
        .div(len(months))
        .mul(100)
        .where(clientes_com_dados)
        .rename("frequencia_recebimentos_recorrentes")
    )

    mean = monthly.mean(axis=1, skipna=True)
    std = monthly.std(axis=1, ddof=1, skipna=True)

    coefficient = (
        std.div(mean.where(mean.ne(0)))
        .mul(100)
        .rename("coeficiente_variacao_recebimentos")
    )

    return frequency, coefficient


def calcular_indicadores(
    frame: pd.DataFrame,
    data_referencia: str | pd.Timestamp,
    periodo_dias: int,
) -> pd.DataFrame:
    """Calcula os indicadores individuais para um periodo valido."""
    if periodo_dias not in PERIODOS_VALIDOS:
        raise ValueError("O periodo deve ser 0, 30, 90 ou 180 dias.")

    reference = pd.Timestamp(data_referencia)
    frame = frame.loc[
        frame["data_hora"].dt.normalize().le(reference.normalize())
    ].copy()
    period, clients, entries, expenses, result = _period_totals(
        frame, reference, periodo_dias
    )
    indicators = pd.concat([entries, expenses, result.rename("resultado_financeiro")], axis=1)
    indicators["comprometimento_entradas"] = _percentage(
        indicators["saidas"], indicators["entradas"]
    )
    indicators["capacidade_poupanca"] = _percentage(
        indicators["resultado_financeiro"], indicators["entradas"]
    )

    consolidated, average = _balances(frame, clients, reference, periodo_dias)
    indicators = pd.concat([indicators, consolidated, average], axis=1)
    transaction_count = period.groupby("id_cliente")["valor"].count().reindex(clients)
    transaction_total = period.groupby("id_cliente")["valor"].sum(min_count=1).reindex(clients)
    indicators["ticket_medio"] = transaction_total.div(transaction_count.where(transaction_count.ne(0)))
    indicators["frequencia_transacional"] = transaction_count

    expense_rows = period["eh_despesa_efetiva"]
    indicators["distribuicao_despesas"] = [
        _distribution(
            period.loc[expense_rows & period["id_cliente"].eq(client), "categoria"],
            period.loc[expense_rows & period["id_cliente"].eq(client), "valor"],
            indicators.loc[client, "saidas"],
        )
        for client in clients
    ]
    latest_accounts = (
        frame.sort_values("data_hora")
        .groupby(["id_cliente", "instituicao", "numero_conta"], as_index=False)
        .last()
    )
    resources = latest_accounts.groupby(["id_cliente", "instituicao"])["saldo_depois"].sum(min_count=1)
    indicators["distribuicao_recursos_instituicao"] = [
        _distribution(
            resources.loc[client].index if client in resources.index.get_level_values(0) else [],
            resources.loc[client] if client in resources.index.get_level_values(0) else pd.Series(dtype=float),
            resources.loc[client].sum() if client in resources.index.get_level_values(0) else np.nan,
        )
        for client in clients
    ]

    frequency, coefficient = _receipt_stability(
        period, clients, reference, periodo_dias
    )
    indicators = pd.concat([indicators, frequency, coefficient], axis=1)
    installments = (
        period["eh_despesa_efetiva"]
        & period["categoria"].eq("parcelas")
    )
    indicators["total_pagamentos_parcelas"] = _sum_by_client(
        period, installments, "total_pagamentos_parcelas", clients
    )
    indicators["comprometimento_parcelas"] = _percentage(
        indicators["total_pagamentos_parcelas"], indicators["entradas"]
    )
    indicators.index.name = "id_cliente"
    indicators["data_referencia"] = reference.date()
    indicators["periodo_dias"] = periodo_dias
    return indicators.reset_index()


def calcular_variacoes(
    frame: pd.DataFrame,
    data_referencia: str | pd.Timestamp,
    periodo_dias: int,
) -> pd.DataFrame:
    """Calcula indicadores e compara com o periodo anterior equivalente."""
    reference = pd.Timestamp(data_referencia)
    current = calcular_indicadores(
        frame, reference, periodo_dias
    ).set_index("id_cliente")
    if periodo_dias == 0:
        current["variacao_entradas"] = np.nan
        current["variacao_saidas"] = np.nan
        return current.reset_index()

    previous = calcular_indicadores(
        frame, reference - pd.Timedelta(days=periodo_dias), periodo_dias
    ).set_index("id_cliente")
    current["variacao_entradas"] = _percentage(
        current["entradas"] - previous["entradas"], previous["entradas"]
    )
    current["variacao_saidas"] = _percentage(
        current["saidas"] - previous["saidas"], previous["saidas"]
    )
    return current.reset_index()


def _merge_distributions(values: pd.Series, weights: pd.Series) -> dict | float:
    merged: dict[str, float] = {}
    total_weight = 0.0
    for value, weight in zip(values, weights):
        if not isinstance(value, dict) or pd.isna(weight) or weight <= 0:
            continue
        for category, percentage in value.items():
            if not pd.isna(percentage):
                merged[category] = merged.get(category, 0.0) + float(percentage) * float(weight)
        total_weight += float(weight)
    if not merged or total_weight == 0:
        return np.nan
    return {category: round(value / total_weight, 2) for category, value in merged.items()}


def consolidar_indicadores(indicadores: pd.DataFrame) -> pd.DataFrame:
    """Consolida os indicadores individuais em uma linha da carteira."""
    if indicadores.empty:
        return pd.DataFrame()

    result = {
        "entradas": indicadores["entradas"].sum(min_count=1),
        "saidas": indicadores["saidas"].sum(min_count=1),
        "resultado_financeiro": indicadores["resultado_financeiro"].sum(min_count=1),
        "saldo_consolidado": indicadores["saldo_consolidado"].sum(min_count=1),
        "saldo_medio": indicadores["saldo_medio"].sum(min_count=1),
        "frequencia_transacional": indicadores["frequencia_transacional"].sum(min_count=1),
        "total_pagamentos_parcelas": indicadores["total_pagamentos_parcelas"].sum(min_count=1),
    }
    result["comprometimento_entradas"] = (
        result["saidas"] / result["entradas"] * 100
        if pd.notna(result["entradas"]) and result["entradas"] != 0
        else np.nan
    )
    result["capacidade_poupanca"] = (
        result["resultado_financeiro"] / result["entradas"] * 100
        if pd.notna(result["entradas"]) and result["entradas"] != 0
        else np.nan
    )
    result["comprometimento_parcelas"] = (
        result["total_pagamentos_parcelas"] / result["entradas"] * 100
        if pd.notna(result["entradas"]) and result["entradas"] != 0
        else np.nan
    )

    transaction_count = indicadores["frequencia_transacional"].sum(min_count=1)
    weighted_ticket = (indicadores["ticket_medio"] * indicadores["frequencia_transacional"]).sum(
        min_count=1
    )
    result["ticket_medio"] = (
        weighted_ticket / transaction_count
        if pd.notna(transaction_count) and transaction_count != 0
        else np.nan
    )
    result["frequencia_recebimentos_recorrentes"] = indicadores[
        "frequencia_recebimentos_recorrentes"
    ].mean()
    result["coeficiente_variacao_recebimentos"] = indicadores[
        "coeficiente_variacao_recebimentos"
    ].mean()
    result["variacao_entradas"] = (
        indicadores["variacao_entradas"].mean()
        if "variacao_entradas" in indicadores
        else np.nan
    )
    result["variacao_saidas"] = (
        indicadores["variacao_saidas"].mean()
        if "variacao_saidas" in indicadores
        else np.nan
    )
    result["distribuicao_despesas"] = _merge_distributions(
        indicadores["distribuicao_despesas"], indicadores["saidas"]
    )
    result["distribuicao_recursos_instituicao"] = _merge_distributions(
        indicadores["distribuicao_recursos_instituicao"], indicadores["saldo_consolidado"]
    )
    result["quantidade_clientes"] = len(indicadores)
    result["data_referencia"] = indicadores["data_referencia"].iloc[0]
    result["periodo_dias"] = indicadores["periodo_dias"].iloc[0]
    return pd.DataFrame([result])


def calcular_visoes_carteira(
    frame: pd.DataFrame,
    data_referencia: str | pd.Timestamp,
    periodo_dias: int,
    instituicao_interna: str = "PAGBANK",
) -> dict[str, pd.DataFrame]:
    """Calcula a visao interna e a visao consolidada da carteira."""
    autorizado = frame.loc[
        frame["instituicao"].eq(instituicao_interna) | frame["open_finance"].eq(1)
    ].copy()
    interno = autorizado.loc[autorizado["instituicao"].eq(instituicao_interna)].copy()
    individual_interno = calcular_indicadores(interno, data_referencia, periodo_dias)
    individual_consolidado = calcular_indicadores(autorizado, data_referencia, periodo_dias)
    return {
        "individual_interno": individual_interno,
        "carteira_interna": consolidar_indicadores(individual_interno),
        "individual_consolidado": individual_consolidado,
        "carteira_consolidada": consolidar_indicadores(individual_consolidado),
    }


def consolidar_historico_carteira(
    frame: pd.DataFrame,
    data_referencia: str | pd.Timestamp,
    periodos: Iterable[int] = (30, 90, 180),
    instituicao_interna: str = "PAGBANK",
) -> pd.DataFrame:
    """Gera a serie consolidada por periodo e perspectiva da carteira."""
    registros = []
    for periodo in periodos:
        visoes = calcular_visoes_carteira(
            frame, data_referencia, periodo, instituicao_interna
        )
        for visao in ("interna", "consolidada"):
            carteira = visoes[f"carteira_{visao}"]
            if carteira.empty:
                continue
            registro = carteira.copy()
            registro.insert(0, "visao", visao)
            registros.append(registro)
    return pd.concat(registros, ignore_index=True) if registros else pd.DataFrame()


def comparar_periodos_carteira(
    frame: pd.DataFrame,
    data_referencia: str | pd.Timestamp,
    periodo_dias: int,
    instituicao_interna: str = "PAGBANK",
) -> pd.DataFrame:
    """Compara os totais da carteira com o periodo equivalente anterior."""
    reference = pd.Timestamp(data_referencia)
    atual = consolidar_historico_carteira(
        frame, reference, (periodo_dias,), instituicao_interna
    )
    anterior = consolidar_historico_carteira(
        frame,
        reference - pd.Timedelta(days=periodo_dias),
        (periodo_dias,),
        instituicao_interna,
    )
    if atual.empty or anterior.empty:
        return pd.DataFrame()

    chaves = ["visao", "periodo_dias"]
    colunas = ["entradas", "saidas", "resultado_financeiro", "saldo_consolidado"]
    comparacao = atual[chaves + colunas].merge(
        anterior[chaves + colunas], on=chaves, suffixes=("_atual", "_anterior")
    )
    for coluna in colunas:
        comparacao[f"variacao_{coluna}"] = _percentage(
            comparacao[f"{coluna}_atual"] - comparacao[f"{coluna}_anterior"],
            comparacao[f"{coluna}_anterior"],
        )
    comparacao["data_referencia"] = reference.date()
    return comparacao
