import { BaseChart, chartTypography, chartColors } from './BaseChart';
import { money } from '../../ui';

export function ForecastComparisonChart({observed, predicted,}: {
    observed: number | null | undefined;
    predicted: number | null | undefined;
}) {

    if (observed == null || predicted == null) {
        return <p className="breakdown-empty">
            Comparação indisponível. São necessários o resultado
            observado e a previsão financeira.
        </p>;
    }

    return <>

        <BaseChart
            height={460}
            option={{
                aria: { enabled: true },

                textStyle: {
                    fontFamily: '"DM Sans", Arial, sans-serif',
                    fontSize: chartTypography.label,
                    color: chartColors.text,
                },

                tooltip: {
                    trigger: 'item',
                    valueFormatter: value => money(Number(value)),
                },

                grid: {
                    top: 35,
                    bottom: 40,
                    left: 10,
                    right: 15,
                    containLabel: true,
                },

                xAxis: {
                    type: 'category',
                    data: [
                        'Observado',
                        'Previsto',
                    ],

                    axisLabel: {
                        color: chartColors.text,
                        fontSize: chartTypography.axis,
                        margin: 18,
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
                    type: 'bar',
                    barWidth: '35%',
                    barMaxWidth: 110,

                    data: [
                        {
                            value: observed,
                            itemStyle: {
                                color: observed < 0
                                    ? chartColors.danger
                                    : chartColors.mint,
                            },
                            label: {
                                position: observed < 0 ? 'bottom' : 'top',
                                fontSize: chartTypography.value,
                                fontWeight: 600,
                                distance: 10,
                            },
                        },
                        {
                            value: predicted,
                            itemStyle: {
                                color: predicted < 0
                                    ? chartColors.danger
                                    : chartColors.mint,
                                opacity: 0.85,
                                borderColor: chartColors.text,
                                borderWidth: 1,
                                borderType: 'dashed',
                            },
                            label: {
                                position: predicted < 0 ? 'bottom' : 'top',
                                fontSize: chartTypography.value,
                                fontWeight: 600,
                                distance: 10,
                            },
                        },
                    ],

                    label: {
                        show: true,
                        position: 'inside',
                        color: chartColors.text,
                        fontSize: chartTypography.value,
                        fontWeight: 600,
                        distance: 8,

                        formatter: params => money(Number(params.value)),
                    },
                }],
            }}
        />

        <p className="live-caption">
            A barra tracejada representa uma estimativa do modelo. A comparação não constitui uma avaliação
            da acurácia preditiva, pois o resultado futuro ainda não foi observado.
        </p>

    </>;
}