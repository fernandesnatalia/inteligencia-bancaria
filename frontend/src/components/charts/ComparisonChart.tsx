import { BaseChart, chartColors } from './BaseChart';

type ComparisonChartProps = {
    values?: Record<string, number> | null;
    unit?: 'count' | 'percent' | 'currency';
    color?: string;
    height?: number;
};

export function ComparisonChart({
                                    values,
                                    unit = 'count',
                                    color = chartColors.mint,
                                    height,
                                }: ComparisonChartProps) {
    const entries = Object.entries(values ?? {})
        .filter(([, value]) => Number.isFinite(value))
        .sort((a, b) => b[1] - a[1]);

    function format(value: number) {
        if (unit === 'currency') {
            return value.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
            });
        }

        return value.toLocaleString('pt-BR', {
            maximumFractionDigits: 2,
        }) + (unit === 'percent' ? '%' : '');
    }

    if (!entries.length) {
        return <p className="breakdown-empty">
            Sem dados disponíveis para comparação.
        </p>;
    }

    return <BaseChart
        height={height ?? Math.max(300, entries.length * 52 + 80)}
        option={{
            aria: {
                enabled: true,
            },

            grid: {
                top: 24,
                bottom: 40,
                left: 16,
                right: 85,
                containLabel: true,
            },

            tooltip: {
                trigger: 'axis',
                axisPointer: {
                    type: 'shadow',
                },
                backgroundColor: '#1b2223',
                borderColor: '#394443',
                textStyle: {
                    color: chartColors.text,
                },
                valueFormatter: value => format(Number(value)),
            },

            xAxis: {
                type: 'value',
                min: unit === 'percent' ? 0 : undefined,
                max: unit === 'percent' ? 100 : undefined,
                axisLabel: {
                    color: chartColors.muted,
                    fontSize: 12,
                    formatter: value => format(Number(value)),
                },
                splitLine: {
                    lineStyle: {
                        color: chartColors.grid,
                        type: 'dashed',
                    },
                },
            },

            yAxis: {
                type: 'category',
                inverse: true,
                data: entries.map(([label]) => label),
                axisLine: {
                    show: false,
                },
                axisTick: {
                    show: false,
                },
                axisLabel: {
                    color: chartColors.text,
                    fontSize: 13,
                    width: 160,
                    overflow: 'break',
                },
            },

            series: [
                {
                    type: 'bar',
                    barMaxWidth: 30,
                    data: entries.map(([, value]) => value),
                    itemStyle: {
                        color,
                        borderRadius: [0, 5, 5, 0],
                    },
                    label: {
                        show: true,
                        position: 'right',
                        color: chartColors.text,
                        fontSize: 14,
                        fontWeight: 600,
                        formatter: params => format(Number(params.value)),
                    },
                },
            ],
        }}
    />;
}