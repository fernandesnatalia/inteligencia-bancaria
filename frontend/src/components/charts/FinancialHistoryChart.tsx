import { useEffect, useState } from 'react';
import { api, type OrigemDados } from '../../api';
import { ApiError } from '../../http';
import { money } from '../../ui';
import { BaseChart, chartColors } from './BaseChart';

type FinancialHistoryChartProps = {
    date: string;
    origin: OrigemDados;
    wallet: boolean;
    clientId?: number;
};

type HistoricalPoint = {
    date: string;
    entradas: number | null;
    saidas: number | null;
    resultado: number | null;
    saldo: number | null;
    status: 'available' | 'unavailable' | 'error';
};

function referenceDates(date: string): string[] {
    const [year, month, day] = date.split('-').map(Number);

    if (!year || !month || !day) return [];

    return Array.from({ length: 6 }, (_, index) => {
        const target = new Date(
            Date.UTC(year, month - 1 - (5 - index), 1)
        );

        const lastDay = new Date(
            Date.UTC(
                target.getUTCFullYear(),
                target.getUTCMonth() + 1,
                0
            )
        ).getUTCDate();

        target.setUTCDate(Math.min(day, lastDay));

        return target.toISOString().slice(0, 10);
    });
}

function referenceLabel(date: string) {
    return date.split('-').reverse().join('/');
}

export function FinancialHistoryChart({date, origin, wallet, clientId,}: FinancialHistoryChartProps) {
    const [points, setPoints] = useState<HistoricalPoint[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        let active = true;

        setPoints([]);

        if (!date || (!wallet && !clientId)) {
            setLoading(false);
            return;
        }

        setLoading(true);

        async function loadHistory() {
            const dates = referenceDates(date);

            const results = await Promise.all(
                dates.map(async (reference): Promise<HistoricalPoint> => {
                    try {
                        const data = wallet
                            ? await api.carteira(reference, 30, origin)
                            : await api.indicadoresCliente(
                                clientId!,
                                reference,
                                30,
                                origin
                            );

                        return {
                            date: reference,
                            entradas: data.entradas ?? null,
                            saidas: data.saidas ?? null,
                            resultado: data.resultadoFinanceiro ?? null,
                            saldo: data.saldoConsolidado ?? null,
                            status: 'available',
                        };

                    } catch (error) {
                        return {
                            date: reference,
                            entradas: null,
                            saidas: null,
                            resultado: null,
                            saldo: null,
                            status: error instanceof ApiError &&
                            error.status === 404
                                ? 'unavailable'
                                : 'error',
                        };
                    }
                })
            );

            if (active) {
                setPoints(results);
                setLoading(false);
            }
        }

        void loadHistory();

        return () => {
            active = false;
        };
    }, [date, origin, wallet, clientId]);

    if (!date || (!wallet && !clientId)) {
        return <p className="breakdown-empty">
            Selecione um cliente e uma data de referência.
        </p>;
    }

    if (loading) {
        return <div className="loading-line" role="status">
            Recuperando histórico financeiro…
        </div>;
    }

    const available = points.filter(
        point => point.status === 'available'
    );

    const errors = points.filter(
        point => point.status === 'error'
    ).length;

    if (!available.length) {
        return <p className="breakdown-empty">
            {errors
                ? 'Não foi possível recuperar o histórico financeiro.'
                : 'Nenhum recorte histórico processado foi localizado.'}
        </p>;
    }

    const first = available[0];
    const last = available[available.length - 1];

    const balanceVariation =
        available.length > 1 &&
        first.saldo != null &&
        last.saldo != null
            ? last.saldo - first.saldo
            : null;

    const negativeResults = available.filter(
        point => point.resultado != null &&
            point.resultado < 0
    ).length;

    const knownResults = available.filter(
        point => point.resultado != null
    ).length;

    return <>

        <div className="financial-analysis-summary">

            <div>
                <span>Recortes recuperados</span>

                <strong>
                    {available.length} de {points.length}
                </strong>
            </div>

            <div>
                <span>Recortes com resultado negativo</span>

                <strong className={
                    negativeResults > 0
                        ? 'financial-negative'
                        : ''
                }>
                    {knownResults
                        ? negativeResults + ' de ' + knownResults
                        : '—'}
                </strong>
            </div>

            <div>
                <span>Variação do saldo entre os recortes disponíveis</span>

                <strong className={
                    balanceVariation == null
                        ? ''
                        : balanceVariation < 0
                            ? 'financial-negative'
                            : 'financial-positive'
                }>
                    {money(balanceVariation)}
                </strong>
            </div>

            <div>
                <span>Último resultado financeiro recuperado</span>

                <strong className={
                    last.resultado == null
                        ? ''
                        : last.resultado < 0
                            ? 'financial-negative'
                            : 'financial-positive'
                }>
                    {money(last.resultado)}
                </strong>
            </div>

        </div>

        <h3 className="history-chart-heading">
            Evolução das entradas, saídas e resultados
        </h3>

        <BaseChart
            height={420}
            option={{
                aria: {
                    enabled: true,
                },

                tooltip: {
                    trigger: 'axis',
                    valueFormatter: value =>
                        value == null
                            ? 'Indisponível'
                            : money(Number(value)),
                },

                legend: {
                    top: 0,
                    textStyle: {
                        color: chartColors.text,
                        fontSize: 13,
                    },
                },

                grid: {
                    top: 60,
                    bottom: 75,
                    left: 25,
                    right: 25,
                    containLabel: true,
                },

                xAxis: {
                    type: 'category',
                    data: points.map(
                        point => referenceLabel(point.date)
                    ),

                    axisLabel: {
                        color: chartColors.text,
                        fontSize: 12,
                        interval: 0,
                        rotate: 25,
                    },
                },

                yAxis: {
                    type: 'value',

                    axisLabel: {
                        color: chartColors.muted,
                        formatter: value => money(Number(value), true),
                    },

                    splitLine: {
                        lineStyle: {
                            color: chartColors.grid,
                            type: 'dashed',
                        },
                    },
                },

                dataZoom: [{
                    type: 'slider',
                    bottom: 5,
                    height: 20,
                    borderColor: chartColors.grid,
                    textStyle: {
                        color: chartColors.muted,
                    },
                }],

                series: [
                    {
                        name: 'Entradas',
                        type: 'bar',
                        barMaxWidth: 36,
                        data: points.map(point => point.entradas),

                        itemStyle: {
                            color: chartColors.lime,
                            borderRadius: [4, 4, 0, 0],
                        },
                    },
                    {
                        name: 'Saídas',
                        type: 'bar',
                        barMaxWidth: 36,
                        data: points.map(point => point.saidas),

                        itemStyle: {
                            color: chartColors.mint,
                            borderRadius: [4, 4, 0, 0],
                        },
                    },
                    {
                        name: 'Resultado financeiro',
                        type: 'line',
                        connectNulls: false,
                        symbolSize: 9,
                        data: points.map(point => point.resultado),

                        lineStyle: {
                            color: chartColors.yellow,
                            width: 3,
                        },

                        itemStyle: {
                            color: chartColors.yellow,
                        },
                    },
                ],
            }}
        />

        <h3 className="history-chart-heading">
            Evolução do saldo financeiro
        </h3>

        <BaseChart
            height={320}
            option={{
                aria: {
                    enabled: true,
                },

                tooltip: {
                    trigger: 'axis',
                    valueFormatter: value =>
                        value == null
                            ? 'Indisponível'
                            : money(Number(value)),
                },

                grid: {
                    top: 25,
                    bottom: 45,
                    left: 25,
                    right: 25,
                    containLabel: true,
                },

                xAxis: {
                    type: 'category',
                    boundaryGap: false,

                    data: points.map(
                        point => referenceLabel(point.date)
                    ),

                    axisLabel: {
                        color: chartColors.text,
                        fontSize: 12,
                        interval: 0,
                        rotate: 25,
                    },
                },

                yAxis: {
                    type: 'value',

                    axisLabel: {
                        color: chartColors.muted,
                        formatter: value => money(Number(value), true),
                    },

                    splitLine: {
                        lineStyle: {
                            color: chartColors.grid,
                            type: 'dashed',
                        },
                    },
                },

                visualMap: {
                    show: false,
                    dimension: 1,

                    pieces: [
                        {
                            lt: 0,
                            color: chartColors.danger,
                        },
                        {
                            gte: 0,
                            color: chartColors.mint,
                        },
                    ],
                },

                series: [{
                    name: 'Saldo financeiro',
                    type: 'line',
                    connectNulls: false,
                    symbol: 'circle',
                    symbolSize: 8,

                    data: points.map(point => point.saldo),

                    lineStyle: {
                        width: 3,
                    },

                    areaStyle: {
                        opacity: 0.15,
                    },

                    markLine: {
                        silent: true,
                        symbol: 'none',

                        data: [{
                            yAxis: 0,
                            name: 'Saldo zero',
                        }],

                        lineStyle: {
                            color: chartColors.neutral,
                            type: 'dashed',
                        },
                    },
                }],
            }}
        />

        <div className="table-scroll">

            <table>
                <thead>
                <tr>
                    <th>Referência</th>
                    <th>Entradas</th>
                    <th>Saídas</th>
                    <th>Resultado</th>
                    <th>Saldo</th>
                    <th>Disponibilidade</th>
                </tr>
                </thead>

                <tbody>
                {points.map(point => <tr key={point.date}>
                    <td>{referenceLabel(point.date)}</td>
                    <td>{money(point.entradas)}</td>
                    <td>{money(point.saidas)}</td>
                    <td>{money(point.resultado)}</td>
                    <td>{money(point.saldo)}</td>
                    <td>
                        {point.status === 'available'
                            ? 'Recuperado' : point.status === 'error' ? 'Falha na consulta' : 'Indisponível'}
                    </td>
                </tr>)}
                </tbody>
            </table>

        </div>

        <p className="live-caption">
            Cada referência representa uma janela de 30 dias.
            As janelas são consultadas em referências mensais consecutivas.
            Recortes indisponíveis não são estimados nem substituídos por zero.
        </p>

        {errors > 0 && <p className="live-caption">
            {errors} consultas apresentaram falha de recuperação.
        </p>}

    </>;
}