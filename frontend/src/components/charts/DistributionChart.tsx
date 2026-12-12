import { BaseChart, chartColors } from './BaseChart';

type DistributionChartProps = {
    values?: Record<string, number> | null;
    colors?: Record<string, string>;
    height?: number;
    unit?: string;
};

export function DistributionChart({
                                      values,
                                      colors,
                                      height = 350,
                                      unit = 'clientes',
                                  }: DistributionChartProps) {
    const entries = Object.entries(values ?? {})
        .filter(([, value]) => Number.isFinite(value) && value >= 0);

    const total = entries.reduce((sum, [, value]) => sum + value, 0);

    if (!total) {
        return <p className="breakdown-empty">
            Sem distribuição disponível para este recorte.
        </p>;
    }

    return <BaseChart
        height={height}
        option={{
            aria: {
                enabled: true,
            },

            tooltip: {
                trigger: 'item',
                backgroundColor: '#1b2223',
                borderColor: '#394443',
                textStyle: {
                    color: chartColors.text,
                    fontSize: 14,
                },
                formatter: '{b}<br/>{c} ' + unit + ' ({d}%)',
            },

            legend: {
                bottom: 0,
                left: 'center',
                type: 'scroll',
                textStyle: {
                    color: chartColors.muted,
                    fontSize: 13,
                },
                itemWidth: 14,
                itemHeight: 14,
            },

            graphic: [
                {
                    type: 'text',
                    left: 'center',
                    top: '34%',
                    style: {
                        text: total.toLocaleString('pt-BR'),
                        fill: chartColors.text,
                        fontSize: 34,
                        fontWeight: 700,
                    },
                },
                {
                    type: 'text',
                    left: 'center',
                    top: '46%',
                    style: {
                        text: unit,
                        fill: chartColors.muted,
                        fontSize: 14,
                    },
                },
            ],

            series: [
                {
                    type: 'pie',
                    radius: ['48%', '72%'],
                    center: ['50%', '42%'],
                    avoidLabelOverlap: true,
                    itemStyle: {
                        borderColor: '#141819',
                        borderWidth: 3,
                        borderRadius: 5,
                    },
                    label: {
                        show: true,
                        formatter: '{d}%',
                        color: chartColors.text,
                        fontSize: 14,
                        fontWeight: 600,
                    },
                    labelLine: {
                        length: 12,
                        length2: 10,
                    },
                    emphasis: {
                        scaleSize: 6,
                    },
                    data: entries.map(([name, value]) => ({
                        name,
                        value,
                        itemStyle: colors?.[name]
                            ? { color: colors[name] }
                            : undefined,
                    })),
                },
            ],
        }}
    />;
}