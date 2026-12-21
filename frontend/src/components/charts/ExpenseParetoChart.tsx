import {BaseChart, categoryColor, chartColors, linePresentation, chartSizes, chartTypography } from './BaseChart';

type ExpenseParetoChartProps = {
    values?: Record<string, number> | null;
    showSummary?: boolean;
};

export function ExpenseParetoChart({values, showSummary = true,}: ExpenseParetoChartProps) {
    const entries = Object.entries(values ?? {})
        .filter(([, value]) => Number.isFinite(value) && value > 0)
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
            height={chartSizes.standard}
            option={{
                aria: {
                    enabled: true,
                },

                textStyle: {
                    fontFamily: '"DM Sans", Arial, sans-serif',
                    fontSize: chartTypography.label,
                    color: chartColors.text,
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
                        fontSize: chartTypography.legend,
                    },
                },

                grid: {
                    top: 45,
                    bottom: 10,
                    left: 10,
                    right: 10,
                    containLabel: true,
                },

                xAxis: {
                    type: 'category',
                    data: entries.map(([name]) =>
                        name.charAt(0).toUpperCase() + name.slice(1)
                    ),
                    axisLabel: {
                        color: chartColors.text,
                        fontSize: chartTypography.axis,
                        interval: 0,
                        rotate: 30,
                        margin: 12,
                    },
                },

                yAxis: [
                    {
                        type: 'value',
                        min: 0,
                        max: 100,
                        axisLabel: {
                            fontSize: chartTypography.axis,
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
                            fontSize: chartTypography.axis,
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
                        barMaxWidth: 36,
                        data: entries.map(([name, value]) => ({
                            value,
                            itemStyle: {
                                color: categoryColor(name),
                            },
                        })),
                        itemStyle: {
                            color: chartColors.mint,
                            borderRadius: [4, 4, 0, 0],
                        },
                        label: {
                            show: true,
                            position: 'top',
                            color: chartColors.text,
                            fontSize: chartTypography.value,
                            formatter: params => format(Number(params.value)),
                        },
                    },
                    {
                        name: 'Participação acumulada',
                        type: 'line',
                        yAxisIndex: 1,
                        data: accumulated,
                        ...linePresentation,

                        lineStyle: {
                            ...linePresentation.lineStyle,
                            color: chartColors.lime,
                        },

                        itemStyle: {
                            color: chartColors.lime,
                        },
                    },
                ],
            }}
        />

        {showSummary && (
            <div className="financial-analysis-summary">
                <div>
                    <span>Concentração nas maiores categorias</span>
                    <strong>{format(concentration)}</strong>
                </div>

                <div>
                    <span>Categorias predominantes</span>

                    <strong className="analysis-category">
                        {entries.slice(0, 2)
                            .map(([name]) => name)
                            .join(' e ')}
                    </strong>
                </div>
            </div>
        )}

    </>;
}