import { BaseChart, chartTypography, chartColors } from './BaseChart';
import type { PortfolioAnalysis } from '../../strategicApi';
import { money, percent } from '../../ui';

export function ForecastDistributionChart({data,}: { data: PortfolioAnalysis; }) {

    const values = data.previsoes
        .map(item => item.resultadoPrevisto)
        .filter(Number.isFinite);

    if (!values.length) {
        return <p className="breakdown-empty">
            Nenhuma previsão financeira disponível.
        </p>;
    }

    const total = values.length;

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
            Math.max(0, Math.floor(value / step) + 5)
        );

        bins[index].count++;
    }

    return <>

        <BaseChart
            height={340}
            option={{
                aria: { enabled: true },

                textStyle: {
                    fontFamily: '"DM Sans", Arial, sans-serif',
                    fontSize: chartTypography.label,
                    color: chartColors.text,
                },

                tooltip: {
                    trigger: 'axis',

                    formatter: params => {
                        const item = Array.isArray(params)
                            ? params[0]
                            : params;

                        const bin = bins[item.dataIndex];

                        return [
                            money(bin.start) + ' até ' + money(bin.end) +
                            (item.dataIndex === bins.length - 1 ? ' (inclusive)' : ' (exclusive)'),
                            bin.count + ' clientes',
                            percent(bin.count / total * 100),
                        ].join('<br/>');
                    },
                },

                grid: {
                    top: 25,
                    bottom: 50,
                    left: 10,
                    right: 15,
                    containLabel: true,
                },

                xAxis: {
                    type: 'category',

                    data: bins.map(bin =>
                        money(bin.start, true)
                    ),

                    axisLabel: {
                        color: chartColors.muted,
                        hideOverlap: true,
                        rotate: 0,
                        fontSize: chartTypography.axis,
                        margin: 12,
                    },

                    name: 'Limite inferior da faixa',
                    nameLocation: 'middle',
                    nameGap: 40,
                    nameTextStyle: {
                        fontSize: chartTypography.axis,
                        color: chartColors.muted,
                    },
                },

                yAxis: {
                    type: 'value',
                    minInterval: 1,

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

                series: [{
                    type: 'bar',
                    name: 'Clientes',
                    barCategoryGap: '15%',
                    barMaxWidth: 55,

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
                        fontSize: chartTypography.value,
                        fontWeight: 600,
                        distance: 6,
                    },
                }],
            }}
        />

        <p className="live-caption">
            A distribuição apresenta a concentração dos clientes em diferentes faixas de resultado financeiro estimado.
            A análise permite identificar a frequência e a magnitude dos resultados positivos e negativos, evidenciando
            diferentes perspectivas de equilíbrio financeiro dentro da carteira. As faixas são definidas a partir das previsões
            disponíveis, incluindo os resultados iguais a zero na primeira faixa não negativa.
        </p>

    </>;
}