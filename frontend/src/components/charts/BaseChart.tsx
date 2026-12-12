import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';

export const chartColors = {
    mint: '#65bfc2',
    lime: '#dce35f',
    yellow: '#e4bb59',
    danger: '#ef7885',
    neutral: '#829398',
    text: '#e7ece9',
    muted: '#b0bfba',
    grid: '#303938',
};

type BaseChartProps = {
    option: EChartsOption;
    height?: number;
    loading?: boolean;
};

export function BaseChart({
                              option,
                              height = 340,
                              loading = false,
                          }: BaseChartProps) {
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
                    fontSize: 14,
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