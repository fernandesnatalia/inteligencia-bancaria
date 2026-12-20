import { useEffect, useState } from 'react';
import { api, type OrigemDados } from '../../api';
import { ApiError } from '../../http';
import { money, Icon } from '../../ui';
import { BaseChart, chartColors, financialColors, chartSizes, chartTypography } from './BaseChart';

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

export function FinancialHistoryChart({date, origin, wallet, clientId}: FinancialHistoryChartProps) {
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
        available.length > 1 && first.saldo != null &&
        last.saldo != null ? last.saldo - first.saldo : null;

    const negativeResults = available.filter(
        point => point.resultado != null && point.resultado < 0
    ).length;

    const knownResults = available.filter(
        point => point.resultado != null
    ).length;

    const positiveResults = available.filter(
        point => point.resultado != null && point.resultado > 0
    ).length;

    const neutralResults = knownResults - negativeResults - positiveResults;

    const balancePoints = available.filter(
        point => point.saldo != null
    );

    const firstBalance = balancePoints[0];

    const lastBalance = balancePoints[balancePoints.length - 1];

    const resultPoints = available.filter(
        point => point.resultado != null
    );

    const bestResult = resultPoints.reduce<HistoricalPoint | undefined>(
        (best, point) => !best || point.resultado! > best.resultado! ? point : best,
        undefined
    );

    const worstResult = resultPoints.reduce<HistoricalPoint | undefined>(
        (worst, point) => !worst || point.resultado! < worst.resultado! ? point : worst,
        undefined
    );

    return <>

        <div className="financial-analysis-summary financial-summary-plain">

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

        <div className="financial-history-grid">

            <div className="financial-history-section">

                <h3 className="history-chart-heading">
                    Evolução das entradas, saídas e resultados
                </h3>

                <BaseChart
                    height={chartSizes.standard}
                        option={{
                            aria: {
                                enabled: true,
                            },

                            textStyle: {
                                fontFamily: '"DM Sans", Arial, sans-serif',
                                fontSize: 14,
                                color: chartColors.text,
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
                                    fontSize: chartTypography.legend,
                                },
                            },

                            grid: {
                                top: 40,
                                bottom: 30,
                                left: 12,
                                right: 16,
                                containLabel: true,
                            },

                            xAxis: {
                                type: 'category',
                                data: points.map(
                                    point => referenceLabel(point.date)
                                ),

                                axisLabel: {
                                    color: chartColors.muted,
                                    fontSize: chartTypography.axis ,
                                    interval: 0,
                                    rotate: 0,
                                    hideOverlap: true,
                                    margin: 12,
                                    formatter: (value: string) => value.slice(0, 5),
                                },
                            },

                            yAxis: {
                                type: 'value',
                                axisLabel: {
                                    color: chartColors.muted,
                                    fontSize: chartTypography.axis,
                                    formatter: value => money(Number(value), true),
                                },

                                splitLine: {
                                    lineStyle: {
                                        color: chartColors.grid,
                                        type: 'dashed',
                                    },
                                },
                            },

                            series: [
                                {
                                    name: 'Entradas',
                                    type: 'bar',
                                    barMaxWidth: 32,
                                    data: points.map(point => point.entradas ?? '-'),

                                    itemStyle: {
                                        color: financialColors.income,
                                        borderRadius: [4, 4, 0, 0],
                                    },
                                },
                                {
                                    name: 'Saídas',
                                    type: 'bar',
                                    barMaxWidth: 32,
                                    data: points.map(point => point.saidas ?? '-'),

                                    itemStyle: {
                                        color: financialColors.expense,
                                        borderRadius: [4, 4, 0, 0],
                                    },
                                },
                                {
                                    name: 'Resultado financeiro',
                                    type: 'line',
                                    connectNulls: false,
                                    symbolSize: 7,
                                    symbol: 'circle',
                                    data: points.map(point => point.resultado ?? '-'),

                                    lineStyle: {
                                        color: chartColors.danger,
                                        width: 3,
                                    },

                                    itemStyle: {
                                        color: chartColors.danger,
                                    },
                                },

                            ],
                        }}
                    />

            </div>

            <div className="financial-history-section">

                <h3 className="history-chart-heading">
                    Evolução do saldo financeiro
                </h3>

                <BaseChart
                    height={chartSizes.standard}
                    option={{
                        aria: {
                            enabled: true,
                        },

                        textStyle: {
                            fontFamily: '"DM Sans", Arial, sans-serif',
                            fontSize: 14,
                            color: chartColors.text,
                        },

                        tooltip: {
                            trigger: 'axis',
                            valueFormatter: value =>
                                value == null
                                    ? 'Indisponível'
                                    : money(Number(value)),
                        },

                        grid: {
                            top: 40,
                            bottom: 30,
                            left: 12,
                            right: 16,
                            containLabel: true,
                        },

                        xAxis: {
                            type: 'category',
                            boundaryGap: false,

                            data: points.map(
                                point => referenceLabel(point.date)
                            ),

                            axisLabel: {
                                color: chartColors.muted,
                                fontSize: chartTypography.axis,
                                interval: 0,
                                rotate: 0,
                                hideOverlap: true,
                                margin: 12,
                                formatter: (value: string) => value.slice(0, 5),
                            },
                        },

                        yAxis: {
                            type: 'value',
                            axisLabel: {
                                color: chartColors.muted,
                                fontSize: chartTypography.axis,
                                formatter: value => money(Number(value), true),
                            },

                            splitLine: {
                                lineStyle: {
                                    color: chartColors.grid,
                                    type: 'dashed',
                                },
                            },
                        },

                        series: [{
                            name: 'Saldo financeiro',
                            type: 'line',
                            connectNulls: false,
                            symbol: 'circle',
                            symbolSize: 8,

                            data: points.map(point =>
                                point.saldo == null
                                    ? '-'
                                    : {
                                        value: point.saldo,
                                        itemStyle: {
                                            color: point.saldo < 0
                                                ? chartColors.danger
                                                : chartColors.mint,
                                        },
                                    }
                            ),

                            lineStyle: {
                                color: chartColors.mint,
                                width: 3,
                            },

                            itemStyle: {
                                color: chartColors.mint,
                            },
                        }],
                    }}
                />

                <div className="strategic-insight">
                    <h3>
                        <Icon name="lightbulb" size={20} />
                        Evolução da disponibilidade financeira
                    </h3>

                    <p>
                        {balancePoints.length > 1 &&
                        firstBalance && lastBalance
                            ? `Entre ${referenceLabel(firstBalance.date)} e ${referenceLabel(lastBalance.date)}, o saldo financeiro passou de ${money(firstBalance.saldo)} para ${money(lastBalance.saldo)}, apresentando uma variação de ${money(lastBalance.saldo! - firstBalance.saldo!)}.`
                            : 'As referências disponíveis são insuficientes para estabelecer uma comparação temporal do saldo financeiro.'}
                    </p>

                    <p>
                        A evolução do saldo permite acompanhar mudanças
                        na posição financeira acumulada. Sua interpretação
                        deve considerar os resultados dos períodos,
                        a abrangência financeira e a disponibilidade
                        das informações.
                    </p>
                </div>
            </div>
        </div>

        <div className="financial-history-section">
            <h3 className="history-chart-heading">
                Evolução do resultado financeiro
            </h3>

            <BaseChart
                height={chartSizes.standard}
                option={{
                    aria: { enabled: true },

                    textStyle: {
                        fontFamily: '"DM Sans", Arial, sans-serif',
                        fontSize: 14,
                        color: chartColors.text,
                    },

                    tooltip: {
                        trigger: 'axis',
                        valueFormatter: value =>
                            value == null || value === '-'
                                ? 'Indisponível'
                                : money(Number(value)),
                    },

                    grid: {
                        top: 40,
                        bottom: 30,
                        left: 12,
                        right: 16,
                        containLabel: true,
                    },

                    xAxis: {
                        type: 'category',
                        data: points.map(
                            point => referenceLabel(point.date)
                        ),
                        axisLabel: {
                            color: chartColors.muted,
                            fontSize: chartTypography.axis,
                            interval: 0,
                            rotate: 0,
                            hideOverlap: true,
                            margin: 12,
                            formatter: (value: string) => value.slice(0, 5),
                        },
                    },

                    yAxis: {
                        type: 'value',
                        axisLabel: {
                            color: chartColors.muted,
                            fontSize: chartTypography.axis,
                            formatter: value =>
                                money(Number(value), true),
                        },
                        splitLine: {
                            lineStyle: {
                                color: chartColors.grid,
                                type: 'dashed',
                            },
                        },
                    },

                    series: [{
                        name: 'Resultado financeiro',
                        type: 'bar',
                        barMaxWidth: 36,

                        data: points.map(point =>
                            point.resultado == null
                                ? '-'
                                : {
                                    value: point.resultado,
                                    itemStyle: {
                                        color: point.resultado < 0
                                            ? chartColors.danger
                                            : point.resultado > 0
                                                ? chartColors.mint
                                                : chartColors.neutral,
                                    },
                                }
                        ),

                        markLine: {
                            silent: true,
                            symbol: 'none',
                            label: { show: false },
                            lineStyle: {
                                color: chartColors.neutral,
                                type: 'solid',
                            },
                            data: [{ yAxis: 0 }],
                        },
                    }],
                }}
            />

            <div className="strategic-insight">
                <h3>
                    <Icon name="lightbulb" size={20} />
                    Comportamento dos resultados financeiros
                </h3>

                <p>
                    {knownResults
                        ? `Entre os ${knownResults} recortes com resultado disponível, ${negativeResults} apresentam déficit financeiro, ${positiveResults} apresentam excedente e ${neutralResults} apresentam equilíbrio entre entradas e saídas.`
                        : 'Não há resultados suficientes para interpretar o comportamento financeiro histórico.'}
                </p>

                <p>
                    {bestResult && worstResult
                        ? `O maior resultado financeiro recuperado foi de ${money(bestResult.resultado)}, na referência de ${referenceLabel(bestResult.date)}, enquanto o menor foi de ${money(worstResult.resultado)}, na referência de ${referenceLabel(worstResult.date)}. Essa amplitude complementa a avaliação da estabilidade financeira ao longo dos recortes disponíveis.`
                        : 'A amplitude dos resultados financeiros está indisponível.'}
                </p>
            </div>
        </div>

        <details className="matrix-details">
            <summary>
                Detalhamento das referências históricas
            </summary>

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
        </details>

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