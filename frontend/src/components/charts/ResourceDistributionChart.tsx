import {BaseChart, chartTypography, chartColors, institutionColors,} from './BaseChart';

type Props = {
    values?: Record<string, number> | null;
};

export function ResourceDistributionChart({ values }: Props) {
    const institutionOrder = ['PAGBANK', 'BANCO2', 'BANCO3', 'BANCO4'];

    const entries = Object.entries(values ?? {})
        .filter(([, value]) => Number.isFinite(value))
        .sort((a, b) =>
            institutionOrder.indexOf(a[0].toUpperCase()) -
            institutionOrder.indexOf(b[0].toUpperCase())
        );

    const format = (value: number) =>
        value.toLocaleString('pt-BR', {
            maximumFractionDigits: 2,
        }) + '%';

    if (!entries.length) {
        return <p className="breakdown-empty">
            Sem distribuição disponível.
        </p>;
    }

    const conventionalDistribution = entries.every(
        ([, value]) => value >= 0 && value <= 100
    );

    if (conventionalDistribution) {
        return (
            <div className="financial-movement-bars">
                {entries.map(([name, value]) => (
                    <div key={name}>
                        <div className="overview-movement-label">
                        <span>
                            {name.toUpperCase() === 'PAGBANK'
                                ? 'PagBank'
                                : name.replace(/^BANCO(\d+)$/i, 'Banco $1')}
                        </span>

                            <strong>{format(value)}</strong>
                        </div>

                        <div className="movement-track">
                            <div
                                style={{
                                    width: `${value}%`,
                                    backgroundColor:
                                        institutionColors[name.toUpperCase()]
                                        ?? chartColors.neutral,
                                }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return <BaseChart
        height={Math.max(120, entries.length * 32 + 65)}
        option={{
            textStyle: {
                fontFamily: '"DM Sans", Arial, sans-serif',
                fontSize: chartTypography.label,
                color: chartColors.text,
            },

            grid: {
                top: 15,
                bottom: 20,
                left: 15,
                right: 55,
                containLabel: true,
            },
            tooltip: {
                trigger: 'axis',
                valueFormatter: value => format(Number(value)),
            },
            xAxis: {
                type: 'value',
                axisLabel: {
                    fontSize: chartTypography.axis,
                    color: chartColors.muted,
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
                data: entries.map(([name]) =>
                    name.toUpperCase() === 'PAGBANK'
                        ? 'PagBank'
                        : name.replace(/^BANCO(\d+)$/i, 'Banco $1')
                ),
                axisLabel: {
                    fontSize: chartTypography.axis,
                    color: chartColors.text,
                },
                axisTick: { show: false },
            },
            series: [{
                type: 'bar',
                barMaxWidth: 12,
                data: entries.map(([name, value]) => ({
                    value,
                    itemStyle: {
                        color: institutionColors[name] ?? chartColors.neutral,
                        borderRadius: 4,
                    },
                    label: {
                        position: value < 0 ? 'left' : 'right',
                    },
                })),
                label: {
                    fontSize: chartTypography.value,
                    show: true,
                    color: chartColors.text,
                    formatter: params => format(Number(params.value)),
                },
            }],
        }}
    />;
}