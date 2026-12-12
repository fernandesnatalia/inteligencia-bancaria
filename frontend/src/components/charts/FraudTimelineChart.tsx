import { BaseChart, chartColors } from './BaseChart';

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
        height={350}
        option={{
            aria: {
                enabled: true,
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
                top: 25,
                bottom: 75,
                left: 20,
                right: 25,
                containLabel: true,
            },

            xAxis: {
                type: 'category',
                data: dates.map(date =>
                    date.slice(8, 10) + '/' + date.slice(5, 7)
                ),
                axisLabel: {
                    color: chartColors.muted,
                    fontSize: 12,
                },
            },

            yAxis: {
                type: 'value',
                min: 0,
                minInterval: 1,
                name: 'Alertas',
                nameTextStyle: {
                    color: chartColors.muted,
                },
                axisLabel: {
                    color: chartColors.muted,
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
                    height: 20,
                    bottom: 10,
                    borderColor: chartColors.grid,
                    textStyle: {
                        color: chartColors.muted,
                    },
                },
            ],

            series: [
                {
                    name: 'Alertas transacionais',
                    type: 'bar',
                    data: dates.map(date => distribution[date]),
                    barMaxWidth: 35,

                    itemStyle: {
                        color: chartColors.danger,
                        borderRadius: [4, 4, 0, 0],
                    },
                },
            ],
        }}
    />;
}