import { BaseChart, chartColors, evidenceColors } from './BaseChart';
import type { Priorizacao } from '../../strategicApi';

type RiskFactorsChartProps = {
    data: Priorizacao;
};

export function RiskFactorsChart({
                                     data,
                                 }: RiskFactorsChartProps) {
    const clients = new Set([
        ...data.determinados.map(item => item.clienteId),
        ...data.indeterminados.map(item => item.clienteId),
    ]);

    const factors = new Map<string, {
        confirmed: number;
        notConfirmed: number;
        undetermined: number;
    }>();

    for (const clientId of clients) {
        const evidences = data.justificativas[clientId] ?? [];
        const seen = new Set<string>();

        for (const evidence of evidences) {
            const match = /^(.+?):\s*(CONFIRMADO|NAO_CONFIRMADO|INDETERMINADO)\s*\|/.exec(evidence);

            if (!match) continue;

            const name = match[1].trim();
            const status = match[2];

            if (seen.has(name)) continue;

            seen.add(name);

            const factor = factors.get(name) ?? {
                confirmed: 0,
                notConfirmed: 0,
                undetermined: 0,
            };

            if (status === 'CONFIRMADO') {
                factor.confirmed++;
            } else if (status === 'NAO_CONFIRMADO') {
                factor.notConfirmed++;
            } else {
                factor.undetermined++;
            }

            factors.set(name, factor);
        }
    }

    const entries = [...factors.entries()]
        .sort((a, b) => b[1].confirmed - a[1].confirmed);

    if (!clients.size || !entries.length) {
        return <p className="breakdown-empty">
            Evidências preventivas indisponíveis para análise.
        </p>;
    }

    const [mainFactor, mainValues] = entries[0];

    const total = clients.size;

    const formatPercentage = (value: number) =>
        (value / total * 100).toLocaleString('pt-BR', {
            maximumFractionDigits: 2,
        }) + '%';

    return <>

        <BaseChart
            height={Math.max(300, entries.length * 36 + 100)}
            option={{
                aria: {
                    enabled: true,
                },

                tooltip: {
                    trigger: 'axis',

                    axisPointer: {
                        type: 'shadow',
                    },

                    formatter: params => {
                        const items = Array.isArray(params)
                            ? params
                            : [params];

                        return [
                            items[0]?.name ?? '',
                            ...items.map(item =>
                                item.seriesName + ': ' +
                                item.value + ' clientes (' +
                                formatPercentage(Number(item.value)) +
                                ')'
                            ),
                        ].join('<br/>');
                    },
                },

                legend: {
                    top: 0,

                    textStyle: {
                        color: chartColors.text,
                        fontSize: 13,
                    },
                },

                grid: {
                    top: 75,
                    bottom: 35,
                    left: 20,
                    right: 35,
                    containLabel: true,
                },

                xAxis: {
                    type: 'value',
                    max: total,
                    minInterval: 1,

                    axisLabel: {
                        color: chartColors.muted,
                        fontSize: 13,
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
                    data: entries.map(([name]) => name),

                    axisLabel: {
                        color: chartColors.text,
                        fontSize: 13,
                        width: 170,
                        overflow: 'break',
                    },
                },

                series: [
                    {
                        name: 'Confirmado',
                        type: 'bar',
                        stack: 'evidences',
                        barMaxWidth: 12,

                        data: entries.map(
                            ([, factor]) => factor.confirmed
                        ),

                        itemStyle: {
                            color: evidenceColors.confirmed,
                        },
                    },
                    {
                        name: 'Não confirmado',
                        type: 'bar',
                        stack: 'evidences',

                        data: entries.map(
                            ([, factor]) => factor.notConfirmed
                        ),

                        itemStyle: {
                            color: evidenceColors.notConfirmed,
                        },
                    },
                    {
                        name: 'Indeterminado',
                        type: 'bar',
                        stack: 'evidences',

                        data: entries.map(
                            ([, factor]) => factor.undetermined
                        ),

                        itemStyle: {
                            color: evidenceColors.undetermined,
                        },
                    },
                    {
                        name: 'Sem evidência recuperada',
                        type: 'bar',
                        stack: 'evidences',

                        data: entries.map(([, factor]) =>
                            total -
                            factor.confirmed -
                            factor.notConfirmed -
                            factor.undetermined
                        ),

                        itemStyle: {
                            color: evidenceColors.missing,
                        },
                    },
                ],
            }}
        />

        <div className="financial-analysis-summary">

            <div>
                <span>Fator confirmado mais incidente</span>

                <strong className="analysis-category">
                    {mainValues.confirmed > 0
                        ? mainFactor
                        : 'Nenhum confirmado'}
                </strong>
            </div>

            <div>
                <span>Clientes com o fator mais incidente</span>

                <strong className="financial-negative">
                    {mainValues.confirmed}
                </strong>
            </div>

            <div>
                <span>Incidência sobre os clientes avaliados</span>

                <strong>
                    {formatPercentage(mainValues.confirmed)}
                </strong>
            </div>

            <div>
                <span>Critérios identificados nas evidências</span>

                <strong>
                    {entries.length}
                </strong>
            </div>

        </div>

        <p className="live-caption">
            Um cliente pode apresentar múltiplos fatores confirmados.
            A ausência de evidência recuperada não equivale a um
            critério não confirmado.
        </p>

    </>;
}