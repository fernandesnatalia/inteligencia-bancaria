import { BaseChart, chartTypography, chartColors } from './BaseChart';

type DistributionChartProps = {
    values?: Record<string, number> | null;
    colors?: Record<string, string>;
    height?: number;
    unit?: string;
    showPercentLabels?: boolean;
};

export function DistributionChart({values, colors, height = 240, unit = 'clientes', showPercentLabels = false,}: DistributionChartProps) {
    const palette = [
        chartColors.mint,
        chartColors.lime,
        chartColors.neutral,
        chartColors.yellow,
        chartColors.danger,
    ];

    const entries = Object.entries(values ?? {})
        .filter(([, value]) => Number.isFinite(value) && value >= 0)
        .map(([name, value], index) => ({
            name,
            value,
            color: colors?.[name] ?? palette[index % palette.length],
        }));

    const total = entries.reduce((sum, item) => sum + item.value, 0);

    if (!total) {
        return (
            <p className="breakdown-empty">
                Sem distribuição disponível para este recorte.
            </p>
        );
    }

    return (
        <div className="distribution-chart">
            <BaseChart
                height={height}
                option={{
                    aria: { enabled: true },

                    textStyle: {
                        fontFamily: '"DM Sans", Arial, sans-serif',
                        fontSize: chartTypography.label,
                        color: chartColors.text,
                    },

                    tooltip: {
                        trigger: 'item',
                        formatter: '{b}<br/>{c} ' + unit + ' ({d}%)',
                    },

                    legend: { show: false },

                    graphic: [
                        {
                            type: 'text',
                            left: 'center',
                            top: '40%',
                            style: {
                                text: total.toLocaleString('pt-BR'),
                                fill: chartColors.text,
                                fontSize: chartTypography.highlight,
                                fontFamily: '"DM Sans", Arial, sans-serif',
                                fontWeight: 700,
                            },
                        },
                        {
                            type: 'text',
                            left: 'center',
                            top: '55%',
                            style: {
                                text: unit,
                                fill: chartColors.muted,
                                fontFamily: '"DM Sans", Arial, sans-serif',
                                fontSize: chartTypography.label,
                            },
                        },
                    ],

                    series: [
                        {
                            type: 'pie',
                            radius: showPercentLabels
                                ? ['53%', '74%']
                                : ['55%', '78%'],
                            center: ['50%', '50%'],

                            itemStyle: {
                                borderRadius: 3,
                                borderWidth: 0,
                            },

                            label: {
                                show: showPercentLabels,
                                position: 'outside',
                                formatter: '{d}%',
                                color: chartColors.text,
                                fontSize: chartTypography.value,
                                fontWeight: 500,
                            },

                            labelLine: { show: false },

                            labelLayout: {
                                hideOverlap: true,
                            },

                            data: entries
                                .filter(item => item.value > 0)
                                .map(item => ({
                                    name: item.name,
                                    value: item.value,
                                    itemStyle: { color: item.color },
                                })),
                        },
                    ],
                }}
            />

            <div className="distribution-legend">
                {entries.map(item => (
                    <div className="distribution-legend-row" key={item.name}>
                        <span
                            className="distribution-legend-marker"
                            style={{ backgroundColor: item.color }}
                        />

                        <span>{item.name}</span>

                        <strong>
                            {item.value.toLocaleString('pt-BR')}
                        </strong>

                        <span className="distribution-legend-percent">
                            {((item.value / total) * 100).toLocaleString(
                                'pt-BR',
                                { maximumFractionDigits: 2 }
                            )}%
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}