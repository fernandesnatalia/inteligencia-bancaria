import { evidenceColors } from './BaseChart';
import type { Priorizacao } from '../../strategicApi';

type RiskFactorsChartProps = {
    data: Priorizacao;
};

export function RiskFactorsChart({data,}: RiskFactorsChartProps) {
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
        return <p className="breakdown-empty">Evidências preventivas indisponíveis para análise.</p>;
    }

    const [mainFactor, mainValues] = entries[0];

    const total = clients.size;

    const formatPercentage = (value: number) =>
        (value / total * 100).toLocaleString('pt-BR', {
            maximumFractionDigits: 2,
        }) + '%';

    return <>

        <div className="risk-factor-list">

            <div className="risk-factor-legend">
                {[
                    ['Confirmado', evidenceColors.confirmed],
                    ['Não confirmado', evidenceColors.notConfirmed],
                    ['Indeterminado', evidenceColors.undetermined],
                    ['Sem evidência recuperada', evidenceColors.missing],
                ].map(([label, color]) => (
                    <span key={label}>
                <i style={{ backgroundColor: color }} />
                        {label}
            </span>
                ))}
            </div>

            {entries.map(([name, factor]) => {
                const items = [
                    {
                        label: 'Confirmados',
                        value: factor.confirmed,
                        color: evidenceColors.confirmed,
                    },
                    {
                        label: 'Não confirmados',
                        value: factor.notConfirmed,
                        color: evidenceColors.notConfirmed,
                    },
                    {
                        label: 'Indeterminados',
                        value: factor.undetermined,
                        color: evidenceColors.undetermined,
                    },
                    {
                        label: 'Sem evidência',
                        value: total -
                            factor.confirmed -
                            factor.notConfirmed -
                            factor.undetermined,
                        color: evidenceColors.missing,
                    },
                ];

                return (
                    <div key={name} className="risk-factor-row">

                        <div className="risk-factor-name">
                            <strong>{name}</strong>

                            <span>
                        {formatPercentage(factor.confirmed)}
                                {' '}de confirmação
                    </span>
                        </div>

                        <div className="composition-bar-track">
                            {items.map(item => (
                                <div
                                    key={item.label}
                                    title={`${item.label}: ${item.value}`}
                                    style={{
                                        width: `${item.value / total * 100}%`,
                                        backgroundColor: item.color,
                                    }}
                                />
                            ))}
                        </div>

                        <div className="risk-factor-counts">
                            {items.map(item => (
                                <div key={item.label}>
                                    <strong>
                                        <i style={{
                                            backgroundColor: item.color,
                                        }} />
                                        {item.value}
                                    </strong>

                                    <span>{item.label}</span>
                                </div>
                            ))}
                        </div>

                    </div>
                );
            })}

        </div>

        <div className="financial-analysis-summary financial-summary-plain risk-compact-summary">

            <div>
                <span>Fator confirmado mais incidente</span>

                <strong>
                    {mainValues.confirmed > 0
                        ? mainFactor
                        : 'Nenhum confirmado'}
                </strong>
            </div>

            <div>
                <span>Clientes com o fator confirmado</span>

                <strong>
                    {mainValues.confirmed}
                    {' · '}
                    {formatPercentage(mainValues.confirmed)}
                </strong>
            </div>

            <div>
                <span>Critérios identificados nas evidências</span>

                <strong>{entries.length}</strong>
            </div>

        </div>

        <div className="strategic-insight">

            <h3>Interpretação das evidências</h3>

            <p>
                {mainValues.confirmed > 0
                    ? `${mainFactor} ${
                        entries.filter(([, factor]) =>
                            factor.confirmed === mainValues.confirmed
                        ).length > 1
                            ? 'está entre os fatores confirmados de maior incidência'
                            : 'é o fator confirmado de maior incidência'
                    }, abrangendo ${formatPercentage(mainValues.confirmed)} dos clientes avaliados.`
                    : 'Nenhum fator confirmado foi recuperado.'}

                {' '}A análise conjunta dos critérios permite identificar diferentes condições de vulnerabilidade
                financeira, considerando tanto o comportamento observado quanto as perspectivas futuras.
            </p>

            <p>
                Um cliente pode apresentar múltiplos fatores confirmados. A ausência de evidência recuperada não equivale
                a um critério não confirmado. A incidência isolada de um fator não determina a classificação final de risco.
            </p>

        </div>

    </>;
}