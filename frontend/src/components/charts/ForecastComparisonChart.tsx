import { BaseChart, chartColors } from './BaseChart';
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

    const variation = predicted - observed;

    return <>aplicou parcial, a bolinha ta branca dentro

        <BaseChart
            height={240}
            option={{
                aria: { enabled: true },

                tooltip: {
                    trigger: 'item',
                    valueFormatter: value => money(Number(value)),
                },

                grid: {
                    top: 45,
                    bottom: 45,
                    left: 20,
                    right: 20,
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
                        fontSize: 13,
                    },
                },

                yAxis: {
                    type: 'value',

                    axisLabel: {
                        color: chartColors.muted,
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
                    barMaxWidth: 55,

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
                            },
                        },
                    ],

                    label: {
                        show: true,
                        position: 'inside',
                        color: chartColors.text,
                        fontWeight: 600,

                        formatter: params =>
                            money(Number(params.value)),
                    },
                }],
            }}
        />

        <div className="financial-analysis-summary">

            <div>
                <span>Variação financeira estimada</span>

                <strong className={
                    variation < 0
                        ? 'financial-negative'
                        : 'financial-positive'
                }>
                    {money(variation)}
                </strong>
            </div>

            <div>
                <span>Perspectiva em relação ao resultado observado</span>

                <strong className="analysis-category">
                    {variation < 0
                        ? 'Redução estimada'
                        : variation > 0
                            ? 'Crescimento estimado'
                            : 'Sem variação estimada'}
                </strong>
            </div>

        </div>

        <p className="live-caption">
            A barra tracejada representa uma estimativa do modelo.
            A comparação não constitui uma avaliação da acurácia
            preditiva, pois o resultado futuro ainda não foi observado.
        </p>

    </>;
}