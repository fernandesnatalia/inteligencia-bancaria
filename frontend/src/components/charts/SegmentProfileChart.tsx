import { BaseChart, chartTypography, chartColors, segmentationColors } from './BaseChart';
import type { SegmentAnalysis } from '../../strategicApi';
import { money, percent } from '../../ui';

type Props = {
    data: SegmentAnalysis;
    view: 'radar' | 'table';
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

const segmentLabels: Record<string, string> = {
    'Baixa movimentação financeira': 'Baixa movimentação',
    'Alta atividade transacional': 'Alta atividade',
    'Pressão financeira elevada': 'Pressão financeira',
};


export function SegmentProfileChart({ data, view }: Props) {

    const segments = [...data.segmentos].sort((a, b) => b.clientes - a.clientes);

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

    function normalize(value: number, index: number) {
        const { min, max } = ranges[index];

        return min === max
            ? 50
            : (value - min) / (max - min) * 100;
    }

    if (view === 'radar') return <>

        {complete.length >= 2 ? <BaseChart
            height={420}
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
                    trigger: 'item',
                },

                legend: {
                    bottom: 8,
                    left: 'center',
                    orient: 'horizontal',
                    icon: 'roundRect',
                    formatter: (name: string) => segmentLabels[name] ?? name,
                    textStyle: {
                        color: chartColors.text,
                        fontSize: chartTypography.legend,
                    },
                },

                radar: {
                    center: ['50%', '42%'],
                    radius: '58%',
                    splitNumber: 5,

                    indicator: dimensions.map(dimension => ({
                        name: dimension.label,
                        max: 100,
                        min: 0,
                    })),

                    axisName: {
                        color: chartColors.text,
                        fontSize: chartTypography.label,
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

                    data: complete.map(segment => ({
                        name: segment.segmento,

                        value: dimensions.map((dimension, axis) =>
                            normalize(
                                segment.indicadores[dimension.key].media!,
                                axis
                            )
                        ),

                        symbolSize: 7,

                        lineStyle: {
                            color: segmentationColors[segment.segmento] ?? chartColors.neutral,
                            width: 2.5,
                        },

                        itemStyle: {
                            color: segmentationColors[segment.segmento] ?? chartColors.neutral,
                        },

                        areaStyle: {
                            color: segmentationColors[segment.segmento] ?? chartColors.neutral,
                            opacity: 0.09,
                        },
                    })),
                }],
            }}
        /> : <p className="breakdown-empty">
            O radar exige pelo menos dois segmentos com todas as dimensões disponíveis.
        </p>}

        <p className="live-caption">
            Escala relativa de 0 a 100, normalizada entre os segmentos com dados completos. Não representa percentual
            financeiro, probabilidade ou classificação de qualidade. Dimensões sem variação recebem valor intermediário
            de 50.
        </p>

    </>;

    return <>

        <div className="table-scroll segment-table">
            <table>
                <thead>
                <tr>
                    <th>Indicador</th>

                    {segments.map(segment =>
                        <th key={segment.segmento}>
                            <span
                                className="segment-table-marker"
                                style={{
                                    backgroundColor:
                                        segmentationColors[segment.segmento]
                                        ?? chartColors.neutral,
                                }}
                            />

                            {segmentLabels[segment.segmento] ?? segment.segmento}

                        </th>
                   )}
                </tr>
                </thead>

                <tbody>
                <tr>
                    <td>Clientes segmentados</td>

                    {segments.map(segment =>
                        <td key={segment.segmento}>{segment.clientes}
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
            As médias consideram somente as observações disponíveis. Os indicadores percentuais são médias dos
            índices individuais, podendo apresentar valores elevados quando as entradas financeiras são reduzidas.
            Clientes sem segmentação não integram esta comparação.
        </p>
    </>;
}