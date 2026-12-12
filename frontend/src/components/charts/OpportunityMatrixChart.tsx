import { BaseChart, chartColors } from './BaseChart';
import type { SegmentAnalysis } from '../../strategicApi';

type Props = {
    data: SegmentAnalysis;
};

const categories = [
    {
        key: 'CENTRALIZACAO_BANCARIA',
        label: 'Centralização bancária',
    },
    {
        key: 'FORMACAO_RESERVAS',
        label: 'Formação de reservas',
    },
    {
        key: 'CRESCIMENTO_CAPACIDADE_FINANCEIRA',
        label: 'Crescimento financeiro',
    },
];

export function OpportunityMatrixChart({ data }: Props) {

    const segments = data.segmentos;

    if (!segments.length) {
        return <p className="breakdown-empty">
            Nenhum segmento disponível para cruzamento comercial.
        </p>;
    }

    function format(value: number) {
        return value.toLocaleString('pt-BR', {
            maximumFractionDigits: 1,
        }) + '%';
    }

    const cells = segments.flatMap((segment, row) =>
        categories.flatMap((category, column) => {

            const criterion = segment.oportunidades[category.key];

            if (!criterion || !segment.clientes) return [];

            const evaluated =
                criterion.confirmados + criterion.naoConfirmados;

            if (!evaluated) return [];

            return [[
                column,
                row,
                criterion.confirmados / segment.clientes * 100,
            ]];
        })
    );

    const totals = categories.map(category => {

        const result = {
            name: category.label,
            confirmados: 0,
            naoConfirmados: 0,
            indeterminados: 0,
            indisponiveis: 0,
        };

        for (const segment of segments) {

            const criterion = segment.oportunidades[category.key];

            if (!criterion) {
                result.indisponiveis += segment.clientes;
                continue;
            }

            result.confirmados += criterion.confirmados;
            result.naoConfirmados += criterion.naoConfirmados;
            result.indeterminados += criterion.indeterminados;
            result.indisponiveis += criterion.indisponiveis;
        }

        return result;
    });

    return <>

        {cells.length > 0 ? <BaseChart
            height={Math.max(360, segments.length * 85 + 150)}
            option={{
                aria: {
                    enabled: true,
                },

                tooltip: {
                    formatter: params => {

                        const item = Array.isArray(params)
                            ? params[0]
                            : params;

                        const [column, row, value] =
                            item.value as number[];

                        const segment = segments[row];
                        const category = categories[column];
                        const criterion = segment.oportunidades[category.key];

                        return [
                            segment.segmento,
                            category.label,
                            'Incidência confirmada: ' + format(value),
                            'Confirmados: ' + criterion.confirmados,
                            'Não confirmados: ' + criterion.naoConfirmados,
                            'Indeterminados: ' + criterion.indeterminados,
                            'Indisponíveis: ' + criterion.indisponiveis,
                            'Clientes no segmento: ' + segment.clientes,
                        ].join('<br/>');
                    },
                },

                grid: {
                    top: 30,
                    bottom: 100,
                    left: 25,
                    right: 20,
                    containLabel: true,
                },

                xAxis: {
                    type: 'category',
                    data: categories.map(category => category.label),

                    axisLabel: {
                        interval: 0,
                        color: chartColors.text,
                        fontSize: 13,
                        width: 110,
                        overflow: 'break',
                    },
                },

                yAxis: {
                    type: 'category',
                    inverse: true,
                    data: segments.map(segment => segment.segmento),

                    axisLabel: {
                        color: chartColors.text,
                        fontSize: 13,
                        width: 155,
                        overflow: 'break',
                    },
                },

                visualMap: {
                    min: 0,
                    max: 100,
                    calculable: true,
                    orient: 'horizontal',
                    bottom: 10,
                    left: 'center',

                    textStyle: {
                        color: chartColors.muted,
                    },

                    inRange: {
                        color: [
                            '#253233',
                            '#38696b',
                            '#65bfc2',
                            '#dce35f',
                        ],
                    },
                },

                series: [{
                    type: 'heatmap',
                    data: cells,

                    label: {
                        show: true,
                        color: '#ffffff',
                        fontSize: 15,
                        fontWeight: 600,

                        formatter: params =>
                            format((params.value as number[])[2]),
                    },

                    itemStyle: {
                        borderColor: '#141819',
                        borderWidth: 4,
                        borderRadius: 5,
                    },
                }],
            }}
        /> : <p className="breakdown-empty">
            Nenhum critério comercial possui avaliação determinada
            nos segmentos recuperados.
        </p>}

        <p className="live-caption">
            Cada célula representa a proporção de clientes com
            oportunidade confirmada sobre o total do segmento.
            Células sem avaliação determinada permanecem vazias.
        </p>

        <h3 className="history-chart-heading">
            Cobertura da avaliação por oportunidade
        </h3>

        <BaseChart
            height={360}
            option={{
                aria: {
                    enabled: true,
                },

                tooltip: {
                    trigger: 'axis',
                    axisPointer: {
                        type: 'shadow',
                    },
                },

                legend: {
                    top: 0,
                    textStyle: {
                        color: chartColors.text,
                        fontSize: 12,
                    },
                },

                grid: {
                    top: 75,
                    bottom: 30,
                    left: 20,
                    right: 30,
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
                    data: totals.map(item => item.name),

                    axisLabel: {
                        color: chartColors.text,
                        width: 150,
                        overflow: 'break',
                    },
                },

                series: [
                    {
                        name: 'Confirmados',
                        type: 'bar',
                        stack: 'coverage',
                        data: totals.map(item => item.confirmados),
                        itemStyle: { color: chartColors.lime },
                    },
                    {
                        name: 'Não confirmados',
                        type: 'bar',
                        stack: 'coverage',
                        data: totals.map(item => item.naoConfirmados),
                        itemStyle: { color: chartColors.mint },
                    },
                    {
                        name: 'Indeterminados',
                        type: 'bar',
                        stack: 'coverage',
                        data: totals.map(item => item.indeterminados),
                        itemStyle: { color: chartColors.yellow },
                    },
                    {
                        name: 'Indisponíveis',
                        type: 'bar',
                        stack: 'coverage',
                        data: totals.map(item => item.indisponiveis),
                        itemStyle: { color: chartColors.neutral },
                    },
                ],
            }}
        />

        <div className="table-scroll">
            <table>
                <thead>
                <tr>
                    <th>Segmento</th>
                    <th>Oportunidade</th>
                    <th>Confirmados</th>
                    <th>Não confirmados</th>
                    <th>Indeterminados</th>
                    <th>Indisponíveis</th>
                    <th>Cobertura</th>
                </tr>
                </thead>

                <tbody>
                {segments.flatMap(segment =>
                    categories.map(category => {

                        const criterion = segment.oportunidades[category.key];

                        if (!criterion) return null;

                        const evaluated =
                            criterion.confirmados + criterion.naoConfirmados;

                        return <tr key={segment.segmento + category.key}>
                            <td>{segment.segmento}</td>
                            <td>{category.label}</td>
                            <td>{criterion.confirmados}</td>
                            <td>{criterion.naoConfirmados}</td>
                            <td>{criterion.indeterminados}</td>
                            <td>{criterion.indisponiveis}</td>
                            <td>
                                {segment.clientes
                                    ? format(evaluated / segment.clientes * 100)
                                    : '—'}
                            </td>
                        </tr>;
                    })
                )}
                </tbody>
            </table>
        </div>

        <p className="live-caption">
            A segmentação utiliza 90 dias de indicadores PagBank.
            As oportunidades utilizam avaliações de 30 dias na mesma
            data de referência. O cruzamento apoia a interpretação
            estratégica e não determina automaticamente ofertas.
        </p>

    </>;
}