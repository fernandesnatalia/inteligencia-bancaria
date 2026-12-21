import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';

export const chartColors = {
    mint: '#397F89',
    lime: '#BFCB52',
    yellow: '#B59450',
    danger: '#C96370',
    neutral: '#728085',
    text: '#C9D3CF',
    muted: '#A4B0AC',
    grid: '#293233',
};

export const financialColors = {
    income: chartColors.mint,
    expense: chartColors.lime,
    positive: chartColors.mint,
    negative: chartColors.danger,
    neutral: chartColors.neutral,
};

export const categoryColors: Record<string, string> = {
    parcelas: chartColors.mint,
    contas: '#438B95',
    mercado: '#5097A0',
    saude: '#5BA0A8',
    educacao: '#65A8AF',
    familia: '#70AFB5',
    lazer: '#7BB6BC',
    transporte: '#86BDC2',
};

export function categoryColor(category: string) {
    const key = category
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLowerCase();

    return categoryColors[key] ?? chartColors.neutral;
}

export const linePresentation = {
    symbol: 'circle' as const,
    symbolSize: 8,
    showSymbol: true,
    lineStyle: {
        width: 2,
    },
};

export const segmentationColors: Record<string, string> = {
    'Baixa movimentação financeira': chartColors.lime,
    'Alta atividade transacional': chartColors.mint,
    'Pressão financeira elevada': chartColors.yellow,
    'Sem segmentação': chartColors.neutral,
};

export const priorityColors: Record<string, string> = {
    Alta: chartColors.danger,
    Média: chartColors.yellow,
    Baixa: chartColors.mint,
    Indeterminada: chartColors.neutral,
};

export const evidenceColors = {
    confirmed: chartColors.danger,
    notConfirmed: chartColors.mint,
    undetermined: '#91a0a3',
    missing: chartColors.neutral,
};

export const institutionColors: Record<string, string> = {
    PAGBANK: chartColors.lime,
    BANCO2: '#5b696e',
    BANCO3: '#545d65',
    BANCO4: '#3d4a50',
};

export const chartSizes = {
    compact: 280,
    standard: 500,
    analytical: 420,
};

export const chartTypography = {
    axis: 12,
    label: 12,
    legend: 12,
    value: 13,
    tooltip: 13,
    highlight: 22,
};

type BaseChartProps = {
    option: EChartsOption;
    height?: number;
    loading?: boolean;
};

export function BaseChart({option, height = chartSizes.standard, loading = false,}: BaseChartProps) {
    return (
        <ReactECharts
            option={{
                backgroundColor: 'transparent',
                color: [
                    chartColors.mint,
                    chartColors.lime,
                    chartColors.yellow,
                    chartColors.danger,
                    chartColors.neutral,
                ],
                textStyle: {
                    fontFamily: 'inherit',
                    fontSize: chartTypography.label,
                    color: chartColors.text,
                },
                animationDuration: 450,
                ...option,
                tooltip: Array.isArray(option.tooltip)
                    ? option.tooltip.map(item => ({
                        ...item,
                        textStyle: {
                            ...item.textStyle,
                            fontSize: chartTypography.tooltip,
                        },
                    }))
                    : option.tooltip && {
                    ...option.tooltip,
                    textStyle: {
                        ...option.tooltip.textStyle,
                        fontSize: chartTypography.tooltip,
                    },
                },
            }}
            style={{
                width: '100%',
                height,
            }}
            opts={{ renderer: 'canvas' }}
            showLoading={loading}
            notMerge
        />
    );
}