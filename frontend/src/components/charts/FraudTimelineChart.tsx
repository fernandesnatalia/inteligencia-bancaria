import { BaseChart, chartColors, chartTypography } from './BaseChart';

type FraudAlert = {
    dataHoraTransacao: string;
};

type FraudTimelineChartProps = {
    alerts: FraudAlert[];
};

export function FraudTimelineChart({
                                       alerts,
                                   }: FraudTimelineChartProps) {
    const distribution: Record<string, number> = {};

    for (const alert of alerts) {
        const date = alert.dataHoraTransacao.slice(0, 10);

        distribution[date] = (distribution[date] ?? 0) + 1;
    }

    const dates = Object.keys(distribution).sort();

    if (!dates.length) {
        return <p className="breakdown-empty">
            Nenhum alerta disponível no recorte.
        </p>;
    }

    return <BaseChart
        height={340}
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
                backgroundColor: '#1b2223',
                borderColor: '#394443',
                textStyle: {
                    color: chartColors.text,
                },
            },

            grid: {
                top: 30,
                bottom: 25,
                left: 10,
                right: 15,
                containLabel: true,
            },

            xAxis: {
                type: 'category',
                data: dates.map(date =>
                    date.slice(8, 10) + '/' + date.slice(5, 7)
                ),
                axisLabel: {
                    color: chartColors.muted,
                    fontSize: chartTypography.axis,
                },
            },

            yAxis: {
                type: 'value',
                min: 0,
                minInterval: 1,
                name: 'Alertas',
                nameTextStyle: {
                    fontSize: chartTypography.axis,
                    color: chartColors.muted,
                },
                axisLabel: {
                    color: chartColors.muted,
                    fontSize: chartTypography.axis,
                },
                splitLine: {
                    lineStyle: {
                        color: chartColors.grid,
                        type: 'dashed',
                    },
                },
            },

            dataZoom: [
                {
                    type: 'inside',
                },
                {
                    type: 'slider',
                    height: 10,
                    bottom: 5,
                    showDetail: false,
                    borderColor: chartColors.grid,
                    textStyle: {
                        fontSize: chartTypography.label,
                        color: chartColors.muted,
                    },
                },
            ],

            series: [
                {
                    name: 'Alertas transacionais',
                    type: 'bar',
                    data: dates.map(date => distribution[date]),
                    barMaxWidth: 24,

                    itemStyle: {
                        color: chartColors.danger,
                        borderRadius: [2, 2, 0, 0],
                    },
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