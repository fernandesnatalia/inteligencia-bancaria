import {chartColors, segmentationColors, evidenceColors,} from './BaseChart';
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

        <details className="matrix-details">
            <summary>Detalhamento das avaliações por segmento</summary>
            <div className="table-scroll">
                <table className="opportunity-matrix">
                    <thead>
                    <tr>
                        <th>Segmento</th>
                        {categories.map(category => (
                            <th key={category.key}>
                                {category.label}
                            </th>
                        ))}
                    </tr>
                    </thead>

                    <tbody>
                    {segments.map(segment => (
                        <tr key={segment.segmento}>
                            <td>
                                <strong>{segment.segmento}</strong>
                                <small>{segment.clientes} clientes</small>
                            </td>

                            {categories.map(category => {
                                const criterion =
                                    segment.oportunidades[category.key];

                                const evaluated = criterion
                                    ? criterion.confirmados + criterion.naoConfirmados
                                    : 0;

                                const value = criterion && evaluated && segment.clientes
                                    ? criterion.confirmados / segment.clientes * 100
                                    : null;

                                return (
                                    <td key={category.key}>
                                        {value === null ? '—' : (
                                            <>
                                                <strong>{format(value)}</strong>
                                                <div className="matrix-track">
                                                    <div
                                                        className="matrix-fill"
                                                        style={{
                                                            width: `${value}%`,
                                                            backgroundColor:
                                                                segmentationColors[segment.segmento]
                                                                ?? chartColors.neutral,
                                                        }}
                                                    />
                                                </div>
                                            </>
                                        )}
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </details>

        <p className="live-caption">
            Cada percentual representa a proporção de clientes com
            oportunidade confirmada sobre o total do segmento.
            O símbolo — indica ausência de avaliação determinada.
        </p>

        <h3 className="history-chart-heading">
            Cobertura da avaliação por oportunidade
        </h3>

        <div className="opportunity-coverage">
            {totals.map(item => {
                const parts = [
                    { label: 'Confirmados', value: item.confirmados, color: evidenceColors.confirmed },
                    { label: 'Não confirmados', value: item.naoConfirmados, color: evidenceColors.notConfirmed },
                    { label: 'Indeterminados', value: item.indeterminados, color: evidenceColors.undetermined },
                    { label: 'Indisponíveis', value: item.indisponiveis, color: evidenceColors.missing },
                ];

                const total = parts.reduce((sum, part) => sum + part.value, 0);

                return (
                    <div key={item.name}>
                        <span>{item.name}</span>

                        <div className="coverage-track">
                            {parts.map(part => (
                                <div
                                    key={part.label}
                                    title={`${part.label}: ${part.value}`}
                                    style={{
                                        width: `${total ? part.value / total * 100 : 0}%`,
                                        backgroundColor: part.color,
                                    }}
                                />
                            ))}
                        </div>
                    </div>
                );
            })}

            <div className="coverage-legend">
                {Object.entries({
                    'Confirmados': evidenceColors.confirmed,
                    'Não confirmados': evidenceColors.notConfirmed,
                    'Indeterminados': evidenceColors.undetermined,
                    'Indisponíveis': evidenceColors.missing,
                }).map(([label, color]) => (
                    <span key={label}>
                <i style={{ backgroundColor: color }} />
                        {label}
            </span>
                ))}
            </div>
        </div>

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