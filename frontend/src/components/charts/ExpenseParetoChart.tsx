import { BaseChart, chartColors } from './BaseChart';

type ExpenseParetoChartProps = {
    values?: Record<string, number> | null;
};

export function ExpenseParetoChart({values,}: ExpenseParetoChartProps) {
    const entries = Object.entries(values ?? {})
        .filter(([, value]) =>
            Number.isFinite(value) && value > 0
        )
        .sort((a, b) => b[1] - a[1]);

    if (!entries.length) {
        return <p className="breakdown-empty">
            Distribuição das despesas indisponível.
        </p>;
    }

    let cumulative = 0;

    const accumulated = entries.map(([, value]) => {
        cumulative += value;
        return Number(cumulative.toFixed(2));
    });

    const concentration = entries
        .slice(0, 2)
        .reduce((sum, [, value]) => sum + value, 0);

    function format(value: number) {
        return value.toLocaleString('pt-BR', {
            maximumFractionDigits: 2,
        }) + '%';
    }

    return <>

        <BaseChart
            height={260}
            option={{
                aria: {
                    enabled: true,
                },

                tooltip: {
                    trigger: 'axis',
                    axisPointer: {
                        type: 'shadow',
                    },
                    valueFormatter: value => format(Number(value)),
                },

                legend: {
                    top: 0,
                    textStyle: {
                        color: chartColors.text,
                        fontSize: 13,
                    },
                },

                grid: {
                    top: 35,
                    bottom: 45,
                    left: 10,
                    right: 15,
                    containLabel: true,
                },

                xAxis: {
                    type: 'category',
                    data: entries.map(([name]) =>
                        name.charAt(0).toUpperCase() + name.slice(1)
                    ),
                    axisLabel: {
                        color: chartColors.text,
                        fontSize: 10,
                        interval: 0,
                        rotate: 35,
                    },
                },

                yAxis: [
                    {
                        type: 'value',
                        min: 0,
                        max: 100,
                        axisLabel: {
                            color: chartColors.muted,
                            formatter: '{value}%',
                        },
                        splitLine: {
                            lineStyle: {
                                color: chartColors.grid,
                                type: 'dashed',
                            },
                        },
                    },
                    {
                        type: 'value',
                        min: 0,
                        max: Math.max(100, cumulative),
                        axisLabel: {
                            color: chartColors.lime,
                            formatter: '{value}%',
                        },
                        splitLine: {
                            show: false,
                        },
                    },
                ],

                series: [
                    {
                        name: 'Participação',
                        type: 'bar',
                        barMaxWidth: 28,
                        data: entries.map(([, value], index) => ({
                            value,
                            itemStyle: {
                                color: chartColors.mint,
                                opacity: Math.max(0.45, 1 - index * 0.08),
                            },
                        })),                        itemStyle: {
                            color: chartColors.mint,
                            borderRadius: [4, 4, 0, 0],
                        },
                        label: {
                            show: true,
                            position: 'top',
                            color: chartColors.text,
                            fontSize: 12,
                            formatter: params => format(Number(params.value)),
                        },
                    },
                    {
                        name: 'Participação acumulada',
                        type: 'line',
                        yAxisIndex: 1,
                        data: accumulated,
                        symbol: 'circle',
                        symbolSize: 4,
                        lineStyle: {
                            width: 2,
                            color: chartColors.lime,
                        },
                        itemStyle: {
                            color: chartColors.lime,
                        },
                    },
                ],
            }}
        />

        <div className="financial-analysis-summary">

            <div>
                <span>Concentração nas maiores categorias</span>
                <strong>{format(concentration)}</strong>
            </div>

            <div>
                <span>Categorias predominantes</span>
                <strong className="analysis-category">
                    {entries.slice(0, 2).map(([name]) => name).join(' e ')}
                </strong>
            </div>

        </div>

    </>;
}