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

export const segmentationColors: Record<string, string> = {
    'Baixa movimentação financeira': chartColors.lime,
    'Alta atividade transacional': chartColors.mint,
    'Pressão financeira elevada': chartColors.neutral,
    'Sem segmentação': '#95A0A3',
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
    BANCO2: '#5e6c71',
    BANCO3: '#444c53',
    BANCO4: '#303b40',
};

export const chartSizes = {
    compact: 240,
    standard: 320,
    analytical: 380,
};

export const chartTypography = {
    axis: 13,
    label: 13,
    legend: 13,
    value: 14,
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