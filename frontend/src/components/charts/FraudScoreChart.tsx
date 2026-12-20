import { BaseChart, chartColors, chartTypography } from './BaseChart';

type FraudAlert = {
    score: number | null;
};

type FraudScoreChartProps = {
    alerts: FraudAlert[];
};

export function FraudScoreChart({
                                    alerts,
                                }: FraudScoreChartProps) {
    const labels = [
        '0–20%',
        '20–40%',
        '40–60%',
        '60–80%',
        '80–100%',
    ];

    const counts = [0, 0, 0, 0, 0];

    const colors = [
        chartColors.mint,
        chartColors.mint,
        chartColors.mint,
        chartColors.mint,
        chartColors.danger,
    ];

    let valid = 0;

    for (const alert of alerts) {
        const score = alert.score;

        if (
            score == null ||
            !Number.isFinite(score) ||
            score < 0 ||
            score > 1
        ) {
            continue;
        }

        const index = Math.min(
            4,
            Math.floor(score * 5)
        );

        counts[index]++;
        valid++;
    }

    if (!valid) {
        return <p className="breakdown-empty">
            Nenhum score disponível para análise.
        </p>;
    }

    return <BaseChart
        height={280}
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
                backgroundColor: '#1b2223',
                textStyle: {
                    color: chartColors.text,
                },
            },

            grid: {
                top: 25,
                bottom: 25,
                left: 10,
                right: 10,
                containLabel: true,
            },

            xAxis: {
                type: 'category',
                data: labels,
                axisLabel: {
                    color: chartColors.muted,
                    fontSize: chartTypography.axis,
                },
            },

            yAxis: {
                type: 'value',
                min: 0,
                minInterval: 1,
                axisLabel: {
                    fontSize: chartTypography.axis,
                    color: chartColors.muted,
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
                    name: 'Alertas',
                    type: 'bar',
                    barMaxWidth: 28,

                    data: counts.map((value, index) => ({
                        value,
                        itemStyle: {
                            color: colors[index],
                            borderRadius: [5, 5, 0, 0],
                        },
                    })),

                    label: {
                        show: true,
                        position: 'top',
                        color: chartColors.text,
                        fontSize: chartTypography.value,
                    },
                },
            ],
        }}
    />;
}