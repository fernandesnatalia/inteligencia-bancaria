import { chartColors, segmentationColors } from './BaseChart';
import type { SegmentAnalysis } from '../../strategicApi';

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

const format = (value: number) =>
    value.toLocaleString('pt-BR', {
        maximumFractionDigits: 1,
    }) + '%';

const count = (value: number) =>
    value.toLocaleString('pt-BR');

export function OpportunityMatrixChart({ data }: { data: SegmentAnalysis }) {

    const segments = [...data.segmentos].sort(
        (a, b) => b.clientes - a.clientes,
    );

    if (!segments.length) {
        return <p className="breakdown-empty">
            Nenhum segmento disponível para cruzamento comercial.
        </p>;
    }

    const cells = segments.flatMap(segment =>
        categories.map(category => {
            const criterion = segment.oportunidades[category.key];

            const evaluated = criterion
                ? criterion.confirmados + criterion.naoConfirmados
                : 0;

            return {
                segment, category, criterion, evaluated,
                value: criterion && evaluated && segment.clientes
                    ? criterion.confirmados / segment.clientes * 100
                    : null,
            };
        }),
    );

    const ranked = cells
        .filter(cell => cell.value != null && cell.value > 0)
        .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    const highest = ranked[0];

    const leaders = highest
        ? ranked.filter(cell => cell.value === highest.value)
        : [];

    const centralization = cells.filter(cell =>
        cell.category.key === 'CENTRALIZACAO_BANCARIA'
        && (cell.criterion?.confirmados ?? 0) > 0,
    ).length;

    return <>
        <div className="commercial-analysis-chart">
            <div className="table-scroll">
                <table className="opportunity-matrix commercial-matrix">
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
                                <div
                                    className="commercial-segment-name"
                                    style={{
                                        borderColor: segmentationColors[segment.segmento]
                                            ?? chartColors.neutral,
                                    }}
                                >
                                    <strong>{segment.segmento}</strong>
                                    <small>{count(segment.clientes)} clientes</small>
                                </div>
                            </td>

                            {cells
                                .filter(cell => cell.segment === segment)
                                .map(cell => (
                                    <td key={cell.category.key}>
                                        <div className="commercial-matrix-cell">
                                            <strong>
                                                {cell.value == null
                                                    ? '—'
                                                    : format(cell.value)}
                                            </strong>

                                            <div className="matrix-track">
                                                <div
                                                    className="matrix-fill"
                                                    style={{
                                                        width: (cell.value ?? 0) + '%',
                                                        backgroundColor:
                                                            segmentationColors[segment.segmento]
                                                            ?? chartColors.neutral,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </td>
                                ))}
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        </div>

        <div className="commercial-coverage-grid commercial-matrix-summary">

            <div>
                <span>Maior incidência observada</span>

                <strong>
                    {highest?.value != null
                        ? format(highest.value)
                        : '—'}
                </strong>

                {leaders.map(cell => (
                    <small key={cell.segment.segmento + cell.category.key}>
                        {cell.category.label} · {cell.segment.segmento}
                    </small>
                ))}
            </div>

            <div>
                <span>Centralização bancária</span>
                <strong>{centralization} de {segments.length}</strong>
                <small>Segmentos com oportunidades confirmadas</small>
            </div>

        </div>

        <div className="commercial-analysis-reading">
            <h3>Leitura do potencial por segmento</h3>

            <p className="live-caption">
                A comparação entre perfis considera as confirmações sobre o total de cada segmento. Diferentes
                coberturas de avaliação podem limitar a interpretação.
            </p>

            <details className="matrix-details">
                <summary>
                    Consultar detalhamento das avaliações por segmento
                </summary>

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
                        {cells.map(({ segment, category, criterion, evaluated }) => (
                            <tr key={segment.segmento + category.key}>
                                <td>{segment.segmento}</td>
                                <td>{category.label}</td>

                                <td>{criterion ? count(criterion.confirmados) : '—'}</td>

                                <td>{criterion ? count(criterion.naoConfirmados) : '—'}</td>

                                <td>{criterion ? count(criterion.indeterminados) : '—'}</td>

                                <td>{count(criterion?.indisponiveis ?? segment.clientes)}</td>

                                <td>{segment.clientes ? format(evaluated / segment.clientes * 100) : '—'}</td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </div>
    </>;
}