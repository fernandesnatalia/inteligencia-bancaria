import { BaseChart, chartColors } from './BaseChart';
import type { PortfolioAnalysis } from '../../strategicApi';
import { money, percent } from '../../ui';

export function ForecastDistributionChart({
                                              data,
                                          }: {
    data: PortfolioAnalysis;
}) {

    const values = data.previsoes
        .map(item => item.resultadoPrevisto)
        .filter(Number.isFinite);

    if (!values.length) {
        return <p className="breakdown-empty">
            Nenhuma previsão financeira disponível.
        </p>;
    }

    const total = values.length;

    const negatives = values.filter(value => value < 0).length;
    const positives = values.filter(value => value > 0).length;
    const neutral = total - negatives - positives;

    const average = values.reduce((sum, value) => sum + value, 0) / total;

    const ordered = [...values].sort((a, b) => a - b);

    const middle = Math.floor(total / 2);

    const median = total % 2
        ? ordered[middle]
        : (ordered[middle - 1] + ordered[middle]) / 2;

    const limit = Math.max(
        1000,
        ...values.map(value => Math.abs(value))
    );

    const step = Math.ceil(limit / 5 / 100) * 100;

    const bins = Array.from({ length: 10 }, (_, index) => ({
        start: (index - 5) * step,
        end: (index - 4) * step,
        count: 0,
    }));

    for (const value of values) {

        const index = Math.min(
            bins.length - 1,
            Math.max(
                0,
                Math.floor(value / step) + 5
            )
        );

        bins[index].count++;
    }

    return <>

        <div className="financial-analysis-summary">

            <div>
                <span>Previsões negativas</span>
                <strong className="financial-negative">
                    {negatives} · {percent(negatives / total * 100)}
                </strong>
            </div>

            <div>
                <span>Previsões positivas</span>
                <strong className="financial-positive">
                    {positives} · {percent(positives / total * 100)}
                </strong>
            </div>

            <div>
                <span>Resultado previsto médio</span>
                <strong>{money(average)}</strong>
            </div>

            <div>
                <span>Resultado previsto mediano</span>
                <strong>{money(median)}</strong>
            </div>

            <div>
                <span>Previsões iguais a zero</span>
                <strong>{neutral}</strong>
            </div>

            <div>
                <span>Previsões disponíveis</span>
                <strong>{total} de {data.registrosPrevisoes}</strong>
            </div>

        </div>

        <BaseChart
            height={430}
            option={{
                aria: { enabled: true },

                tooltip: {
                    trigger: 'axis',

                    formatter: params => {
                        const item = Array.isArray(params)
                            ? params[0]
                            : params;

                        const bin = bins[item.dataIndex];

                        return [
                            money(bin.start) + ' a ' + money(bin.end),
                            bin.count + ' clientes',
                            percent(bin.count / total * 100),
                        ].join('<br/>');
                    },
                },

                grid: {
                    top: 35,
                    bottom: 75,
                    left: 25,
                    right: 25,
                    containLabel: true,
                },

                xAxis: {
                    type: 'category',

                    data: bins.map(bin =>
                        money(bin.start, true)
                    ),

                    axisLabel: {
                        color: chartColors.muted,
                        interval: 0,
                        rotate: 30,
                    },

                    name: 'Limite inferior da faixa',
                    nameLocation: 'middle',
                    nameGap: 65,
                },

                yAxis: {
                    type: 'value',
                    minInterval: 1,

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

                series: [{
                    type: 'bar',
                    name: 'Clientes',
                    barCategoryGap: '5%',

                    data: bins.map(bin => ({
                        value: bin.count,

                        itemStyle: {
                            color: bin.end <= 0
                                ? chartColors.danger
                                : chartColors.mint,

                            borderRadius: [4, 4, 0, 0],
                        },
                    })),

                    label: {
                        show: true,
                        position: 'top',
                        color: chartColors.text,
                    },
                }],
            }}
        />

        <p className="live-caption">
            Distribuição dos resultados estimados para os próximos
            30 dias. A média e a mediana consideram somente
            previsões disponíveis. As faixas são calculadas
            dinamicamente a partir dos resultados recuperados.
        </p>

    </>;
}