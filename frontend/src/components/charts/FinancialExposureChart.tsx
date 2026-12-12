import { BaseChart, chartColors } from './BaseChart';
import type { PortfolioAnalysis } from '../../strategicApi';
import { money, percent } from '../../ui';

export function FinancialExposureChart({
                                           data,
                                       }: {
    data: PortfolioAnalysis;
}) {

    const available = data.exposicoes.filter(item =>
        item.comprometimento != null &&
        Number.isFinite(item.comprometimento)
    );

    const complete = available.filter(item =>
        item.resultadoFinanceiro != null &&
        Number.isFinite(item.resultadoFinanceiro)
    );

    const ranges = [
        { label: 'Abaixo de 25%', min: -Infinity, max: 25 },
        { label: '25% a 50%', min: 25, max: 50 },
        { label: '50% a 75%', min: 50, max: 75 },
        { label: '75% a 100%', min: 75, max: 100 },
        { label: '100% ou mais', min: 100, max: Infinity },
    ];

    const distribution = ranges.map(range =>
        available.filter(item =>
            item.comprometimento! >= range.min &&
            item.comprometimento! < range.max
        ).length
    );

    const attention = complete.filter(item =>
        item.comprometimento! >= 100 &&
        item.resultadoFinanceiro! < 0
    );

    const points = complete.map(item => ({
        value: [
            item.comprometimento!,
            item.resultadoFinanceiro!,
        ],

        itemStyle: {
            color: item.comprometimento! >= 100 &&
            item.resultadoFinanceiro! < 0
                ? chartColors.danger
                : chartColors.mint,
        },
    }));

    if (!available.length) {
        return <p className="breakdown-empty">
            Indicadores de comprometimento indisponíveis.
        </p>;
    }

    return <>

        <div className="financial-analysis-summary">

            <div>
                <span>Comprometimento igual ou superior a 100%</span>
                <strong className="financial-negative">
                    {distribution[4]}
                </strong>
            </div>

            <div>
                <span>Comprometimento elevado e resultado negativo</span>
                <strong className="financial-negative">
                    {attention.length}
                </strong>
            </div>

            <div>
                <span>Clientes com comprometimento disponível</span>
                <strong>
                    {available.length} de {data.registrosIndicadores}
                </strong>
            </div>

            <div>
                <span>Clientes com ambos os indicadores disponíveis</span>
                <strong>
                    {complete.length} de {data.registrosIndicadores}
                </strong>
            </div>

        </div>

        <h3 className="history-chart-heading">
            Distribuição do comprometimento das entradas
        </h3>

        <BaseChart
            height={350}
            option={{
                aria: { enabled: true },

                tooltip: {
                    trigger: 'axis',

                    formatter: params => {
                        const item = Array.isArray(params)
                            ? params[0]
                            : params;

                        const count = Number(item.value);

                        return [
                            item.name,
                            count + ' clientes',
                            percent(count / available.length * 100),
                        ].join('<br/>');
                    },
                },

                grid: {
                    top: 35,
                    bottom: 30,
                    left: 25,
                    right: 45,
                    containLabel: true,
                },

                xAxis: {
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

                yAxis: {
                    type: 'category',
                    inverse: true,
                    data: ranges.map(range => range.label),

                    axisLabel: {
                        color: chartColors.text,
                        fontSize: 13,
                    },
                },

                series: [{
                    type: 'bar',
                    barMaxWidth: 36,

                    data: distribution.map((value, index) => ({
                        value,

                        itemStyle: {
                            color: [
                                chartColors.mint,
                                chartColors.mint,
                                chartColors.lime,
                                chartColors.yellow,
                                chartColors.danger,
                            ][index],

                            borderRadius: [0, 5, 5, 0],
                        },
                    })),

                    label: {
                        show: true,
                        position: 'right',
                        color: chartColors.text,
                    },
                }],
            }}
        />

        <h3 className="history-chart-heading">
            Mapa de exposição financeira
        </h3>

        {complete.length > 0 ? <BaseChart
            height={480}
            option={{
                aria: { enabled: true },

                tooltip: {
                    trigger: 'item',

                    formatter: params => {
                        const item = Array.isArray(params)
                            ? params[0]
                            : params;

                        const [commitment, result] =
                            item.value as number[];

                        return [
                            'Comprometimento: ' + percent(commitment),
                            'Resultado: ' + money(result),
                        ].join('<br/>');
                    },
                },

                grid: {
                    top: 35,
                    bottom: 100,
                    left: 25,
                    right: 35,
                    containLabel: true,
                },

                xAxis: {
                    type: 'value',
                    name: 'Comprometimento das entradas',
                    nameLocation: 'middle',
                    nameGap: 35,

                    axisLabel: {
                        color: chartColors.muted,
                        formatter: '{value}%',
                    },

                    splitLine: {
                        lineStyle: {
                            color: chartColors.grid,
                        },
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
                        },
                    },
                },

                dataZoom: [
                    {
                        type: 'inside',
                        xAxisIndex: 0,
                    },
                    {
                        type: 'slider',
                        xAxisIndex: 0,
                        bottom: 5,
                        height: 20,
                    },
                ],

                series: [{
                    type: 'scatter',
                    name: 'Clientes',
                    symbolSize: 11,
                    data: points,

                    itemStyle: {
                        opacity: 0.75,
                    },

                    markLine: {
                        silent: true,
                        symbol: 'none',

                        lineStyle: {
                            type: 'dashed',
                            color: chartColors.yellow,
                        },

                        data: [
                            {
                                xAxis: 100,
                                name: '100%',
                            },
                            {
                                yAxis: 0,
                                name: 'Resultado zero',
                            },
                        ],
                    },
                }],
            }}
        /> : <p className="breakdown-empty">
            Nenhum cliente possui ambos os indicadores disponíveis.
        </p>}

        <p className="live-caption">
            Cada ponto representa um cliente. A região de atenção
            combina comprometimento igual ou superior a 100%
            e resultado financeiro negativo. Esse destaque
            é descritivo e não substitui a classificação de risco
            produzida pelas regras de negócio.
        </p>

    </>;
}