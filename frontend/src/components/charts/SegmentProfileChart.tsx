import { BaseChart, chartColors } from './BaseChart';
import type { SegmentAnalysis } from '../../strategicApi';
import { money, percent } from '../../ui';

type Props = {
    data: SegmentAnalysis;
};

const dimensions = [
    { key: 'movimentacao', label: 'Movimentação' },
    { key: 'comprometimento', label: 'Comprometimento' },
    { key: 'instabilidade', label: 'Instabilidade' },
    { key: 'poupanca', label: 'Poupança' },
    { key: 'recorrencia', label: 'Recorrência' },
];

const financialMetrics = [
    { key: 'entradas', label: 'Entradas médias', currency: true },
    { key: 'saidas', label: 'Saídas médias', currency: true },
    { key: 'resultadoFinanceiro', label: 'Resultado médio', currency: true },
    { key: 'saldo', label: 'Saldo médio', currency: true },
    { key: 'ticketMedio', label: 'Ticket médio', currency: true },
    { key: 'comprometimento', label: 'Comprometimento médio', currency: false },
    { key: 'poupanca', label: 'Capacidade de poupança média', currency: false },
];

export function SegmentProfileChart({ data }: Props) {

    const segments = data.segmentos;

    if (!segments.length) {
        return <p className="breakdown-empty">
            Nenhum segmento processado disponível.
        </p>;
    }

    const complete = segments.filter(segment =>
        dimensions.every(dimension =>
            segment.indicadores[dimension.key]?.media != null
        )
    );

    const ranges = dimensions.map(dimension => {

        const values = complete.map(segment =>
            segment.indicadores[dimension.key].media!
        );

        return {
            min: Math.min(...values),
            max: Math.max(...values),
        };
    });

    const palette = [
        chartColors.mint,
        chartColors.yellow,
        chartColors.neutral,
        chartColors.lime,
        chartColors.danger,
    ];

    function normalize(value: number, index: number) {
        const { min, max } = ranges[index];

        return min === max
            ? 50
            : (value - min) / (max - min) * 100;
    }

    return <>

        {complete.length >= 2 ? <BaseChart
            height={480}
            option={{
                aria: {
                    enabled: true,
                },

                tooltip: {
                    trigger: 'item',
                },

                legend: {
                    bottom: 0,
                    orient: 'vertical',
                    textStyle: {
                        color: chartColors.text,
                        fontSize: 13,
                    },
                },

                radar: {
                    center: ['50%', '43%'],
                    radius: '62%',
                    splitNumber: 5,

                    indicator: dimensions.map(dimension => ({
                        name: dimension.label,
                        max: 100,
                        min: 0,
                    })),

                    axisName: {
                        color: chartColors.text,
                        fontSize: 13,
                    },

                    splitLine: {
                        lineStyle: {
                            color: chartColors.grid,
                        },
                    },

                    axisLine: {
                        lineStyle: {
                            color: chartColors.grid,
                        },
                    },

                    splitArea: {
                        areaStyle: {
                            color: ['transparent', '#192021'],
                        },
                    },
                },

                series: [{
                    type: 'radar',

                    data: complete.map((segment, index) => ({
                        name: segment.segmento,

                        value: dimensions.map((dimension, axis) =>
                            normalize(
                                segment.indicadores[dimension.key].media!,
                                axis
                            )
                        ),

                        symbolSize: 7,

                        lineStyle: {
                            color: palette[index % palette.length],
                            width: 2.5,
                        },

                        itemStyle: {
                            color: palette[index % palette.length],
                        },

                        areaStyle: {
                            color: palette[index % palette.length],
                            opacity: 0.09,
                        },
                    })),
                }],
            }}
        /> : <p className="breakdown-empty">
            O radar exige pelo menos dois segmentos com todas
            as dimensões disponíveis.
        </p>}

        <p className="live-caption">
            Escala relativa de 0 a 100, normalizada entre os segmentos
            com dados completos. Não representa percentual financeiro,
            probabilidade ou classificação de qualidade.
            Dimensões sem variação recebem valor intermediário de 50.
        </p>

        <h3 className="history-chart-heading">
            Comparação financeira dos segmentos
        </h3>

        <div className="table-scroll">
            <table>
                <thead>
                <tr>
                    <th>Indicador</th>

                    {segments.map(segment =>
                        <th key={segment.segmento}>
                            {segment.segmento}
                        </th>
                    )}
                </tr>
                </thead>

                <tbody>
                <tr>
                    <td>Clientes segmentados</td>

                    {segments.map(segment =>
                        <td key={segment.segmento}>
                            {segment.clientes}
                        </td>
                    )}
                </tr>

                {financialMetrics.map(metric =>
                    <tr key={metric.key}>
                        <td>{metric.label}</td>

                        {segments.map(segment => {

                            const value = segment.indicadores[metric.key];

                            return <td key={segment.segmento}>
                                <strong>
                                    {metric.currency
                                        ? money(value?.media)
                                        : percent(value?.media)}
                                </strong>

                                <small className="analytic-coverage">
                                    {value?.observacoes ?? 0} de {
                                    segment.clientes
                                } clientes
                                </small>
                            </td>;
                        })}
                    </tr>
                )}
                </tbody>
            </table>
        </div>

        <p className="live-caption">
            As médias consideram somente observações disponíveis.
            Clientes sem segmentação não integram esta comparação.
        </p>
    </>;
}