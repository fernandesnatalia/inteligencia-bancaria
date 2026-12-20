import { BaseChart, chartTypography, chartColors } from './BaseChart';
import type { PortfolioAnalysis } from '../../strategicApi';
import { money, percent, Panel } from '../../ui';

export function FinancialExposureChart({data,}: {
    data: PortfolioAnalysis;
}) {
    const available = data.exposicoes.filter(
        item =>
            item.comprometimento != null &&
            Number.isFinite(item.comprometimento)
    );

    const complete = available.filter(
        item =>
            item.resultadoFinanceiro != null &&
            Number.isFinite(item.resultadoFinanceiro)
    );

    const elevated = available.filter(
        item => item.comprometimento! >= 100
    ).length;

    const ranges = [
        {
            label: 'Abaixo de 100%',
            value: available.length - elevated,
            color: chartColors.mint,
        },
        {
            label: '100% ou mais',
            value: elevated,
            color: chartColors.danger,
        },
    ];

    const points = complete.map(item => ({
        value: [
            item.comprometimento!,
            item.resultadoFinanceiro!,
        ],
        itemStyle: {
            color:
                item.comprometimento! >= 100 &&
                item.resultadoFinanceiro! < 0
                    ? chartColors.danger
                    : chartColors.mint,
        },
    }));

    return (
        <div className="financial-history-grid risk-grid risk-exposure-grid">

            <Panel
                title="Comprometimento das entradas"
                subtitle="Relação entre saídas e recursos recebidos"
                className="reference-panel risk-panel"
            >
                {available.length > 0 ? (
                    <>
                        <div className="priority-bars">
                            {ranges.map(range => (
                                <div key={range.label}>
                                    <div className="priority-bar-label">
                                        <span>{range.label}</span>

                                        <strong>
                                            {range.value} · {percent(
                                            range.value / available.length * 100
                                        )}
                                        </strong>
                                    </div>

                                    <div className="priority-bar-track">
                                        <div
                                            style={{
                                                width: `${range.value / available.length * 100}%`,
                                                backgroundColor: range.color,
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <p className="live-caption">
                            Em {percent(elevated / available.length * 100)}{' '}dos clientes com comprometimento disponível,
                            as saídas atingiram ou superaram o total recebido. Essa condição indica redução ou ausência de margem
                            financeira no período analisado.
                        </p>
                    </>
                ) : (
                    <p className="breakdown-empty">
                        Indicadores de comprometimento indisponíveis.
                    </p>
                )}
            </Panel>

            <Panel
                title="Mapa de exposição financeira"
                subtitle="Resultado financeiro × comprometimento das entradas"
                className="reference-panel risk-panel"
            >
                {complete.length > 0 ? (
                    <BaseChart
                        height={340}
                        option={{
                            aria: {
                                enabled: true
                            },

                            textStyle: {
                                fontFamily: '"DM Sans", Arial, sans-serif',
                                fontSize: chartTypography.label,
                                color: chartColors.text,
                            },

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
                                top: 20,
                                bottom: 50,
                                left: 10,
                                right: 20,
                                containLabel: true,
                            },

                            xAxis: {
                                type: 'value',
                                splitNumber: 4,

                                axisLabel: {
                                    color: chartColors.muted,
                                    fontSize: chartTypography.axis,
                                    hideOverlap: true,
                                    formatter: value =>
                                        Number(value).toLocaleString('pt-BR', {
                                            maximumFractionDigits: 0,
                                        }) + '%',
                                },

                                splitLine: {
                                    lineStyle: {
                                        color: chartColors.grid,
                                        type: 'dashed',
                                    },
                                },
                            },

                            yAxis: {
                                type: 'value',
                                splitNumber: 5,

                                axisLabel: {
                                    color: chartColors.muted,
                                    fontSize: chartTypography.axis,
                                    formatter: value =>
                                        money(Number(value), true),
                                },

                                splitLine: {
                                    lineStyle: {
                                        color: chartColors.grid,
                                        type: 'dashed',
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
                                    height: 12,
                                },
                            ],

                            series: [{
                                type: 'scatter',
                                name: 'Clientes',
                                symbolSize: 7,
                                data: points,

                                itemStyle: {
                                    opacity: 0.8,
                                },

                                markLine: {
                                    silent: true,
                                    symbol: 'none',
                                    lineStyle: {
                                        type: 'dashed',
                                        color: chartColors.neutral,
                                    },
                                    data: [
                                        { xAxis: 100 },
                                        { yAxis: 0 },
                                    ],
                                    label: {
                                        show: false,
                                    },
                                },
                            }],
                        }}
                    />
                ) : (
                    <p className="breakdown-empty">
                        Nenhum cliente possui ambos os indicadores disponíveis.
                    </p>
                )}

                <p className="live-caption">
                    Cada ponto representa um cliente. Os pontos destacados em vermelho combinam comprometimento igual ou superior
                    a 100% e resultado financeiro negativo. Esse destaque complementa a análise preventiva e não substitui a
                    classificação de risco.
                </p>
            </Panel>

        </div>
    );
}