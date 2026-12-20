import { BaseChart, chartColors, chartTypography } from './BaseChart';

type FraudHeatmapChartProps = { alerts: { dataHoraTransacao: string; }[]; };

export function FraudHeatmapChart({alerts,}: FraudHeatmapChartProps) {
    const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo',];

    const hours = Array.from(
        { length: 12 },
        (_, index) =>
            String(index * 2).padStart(2, '0') + 'h–' +
            String(index * 2 + 1).padStart(2, '0') + 'h'
    );

    const matrix = Array.from(
        { length: 7 },
        () => Array<number>(12).fill(0)
    );

    let validAlerts = 0;

    for (const alert of alerts) {
        const timestamp = alert.dataHoraTransacao;

        const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):/.exec(timestamp);

        if (!match) continue;

        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        const hour = Number(match[4]);

        if (hour < 0 || hour > 23) continue;

        const date = new Date(Date.UTC(year, month - 1, day));

        if (
            date.getUTCFullYear() !== year ||
            date.getUTCMonth() !== month - 1 ||
            date.getUTCDate() !== day
        ) continue;

        const weekday = (date.getUTCDay() + 6) % 7;
        const interval = Math.floor(hour / 2);

        matrix[weekday][interval]++;
        validAlerts++;
    }

    if (!validAlerts) {
        return <p className="breakdown-empty">
            Nenhum alerta com data e horário válidos.
        </p>;
    }

    const activeHours = hours
        .map((_, index) => index)
        .filter(index => matrix.some(row => row[index] > 0));

    const firstHour = activeHours[0];
    const lastHour = activeHours[activeHours.length - 1];

    const visibleHours = hours.slice(firstHour, lastHour + 1);

    const data = matrix.flatMap((row, day) =>
        row.slice(firstHour, lastHour + 1)
            .map((value, hour) => [hour, day, value])
    );

    const maximum = Math.max(...data.map(item => item[2]));

    const peaks = data.filter(item => item[2] === maximum);

    const peak = peaks[0];

    const peakPercentage = maximum / validAlerts * 100;

    const dayCounts = matrix.map(row =>
        row.reduce((sum, count) => sum + count, 0)
    );

    const leadingDayCount = Math.max(...dayCounts);

    const leadingDays = days.filter(
        (_, index) => dayCounts[index] === leadingDayCount
    );

    const leadingDayPercentage =
        leadingDayCount / validAlerts * 100;

    const formatPercentage = (value: number) =>
        value.toLocaleString('pt-BR', {
            maximumFractionDigits: 2,
        }) + '%';

    return <>

        <div className="fraud-heatmap-scroll">
            <div
                className="fraud-heatmap-chart"
                style={{
                    minWidth: Math.max(540, visibleHours.length * 74 + 100),
                }}
            >

            <BaseChart
                height={320}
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
                        position: 'top',

                        formatter: params => {
                            const item = Array.isArray(params)
                                ? params[0]
                                : params;

                            const [hour, day, count] =
                                item.value as number[];

                            return [
                                days[day],
                                visibleHours[hour],
                                count + ' alertas',
                                (count / validAlerts * 100)
                                    .toFixed(2) + '% dos alertas válidos',
                            ].join('<br/>');
                        },
                    },

                    grid: {
                        top: 15,
                        bottom: 65,
                        left: 10,
                        right: 15,
                        containLabel: true,
                    },

                    xAxis: {
                        type: 'category',
                        data: visibleHours,

                        axisLabel: {
                            color: chartColors.muted,
                            fontSize: chartTypography.axis,
                            interval: 0,
                            rotate: 0,
                            margin: 10,
                        },

                        splitArea: {
                            show: true,
                        },
                    },

                    yAxis: {
                        type: 'category',
                        data: days,
                        inverse: true,

                        axisLabel: {
                            color: chartColors.text,
                            fontSize: chartTypography.axis,
                            interval: 0,
                        },
                    },

                    visualMap: {
                        min: 0,
                        max: maximum,
                        calculable: false,
                        orient: 'horizontal',
                        left: 'center',
                        bottom: 5,
                        itemWidth: 12,
                        itemHeight: 160,

                        text: [
                            'Maior concentração',
                            'Menor concentração',
                        ],

                        textStyle: {
                            color: chartColors.muted,
                            fontSize: chartTypography.legend,
                        },

                        inRange: {
                            color: [
                                '#152527',
                                '#1b4347',
                                '#1c575c',
                                '#2a7177',
                                '#6aacaf',
                            ],
                        },
                    },

                    series: [{
                        name: 'Alertas transacionais',
                        type: 'heatmap',
                        data,

                        label: {
                            show: true,
                            fontSize: chartTypography.value,
                            color: chartColors.text,

                            formatter: params => {
                                const value =
                                    (params.value as number[])[2];

                                return value > 0
                                    ? String(value)
                                    : '';
                            },
                        },

                        itemStyle: {
                            borderWidth: 2,
                            borderColor: '#141819',
                            borderRadius: 3,
                        },

                        emphasis: {
                            itemStyle: {
                                borderColor: '#bac1bc',
                                borderWidth: 2,
                            },
                        },
                    }],
                }}
            />
            </div>
        </div>

        <div className="financial-analysis-summary financial-summary-plain risk-compact-summary heatmap-summary">

            <div>
                <span>Faixa de maior concentração</span>

                <strong className="analysis-category">
                    {peaks.length === 1
                        ? days[peak[1]] + ' · ' + visibleHours[peak[0]]
                        : peaks.length + ' faixas empatadas'}
                </strong>
            </div>

            <div>
                <span>Alertas por faixa de maior concentração</span>

                <strong className="financial-warning">
                    {maximum}
                </strong>
            </div>

            <div>
                <span>Participação de cada faixa de pico</span>

                <strong>
                    {peakPercentage.toLocaleString('pt-BR', {
                        maximumFractionDigits: 2,
                    })}%
                </strong>
            </div>

            <div>
                <span>Alertas considerados na análise</span>

                <strong>
                    {validAlerts} de {alerts.length}
                </strong>
            </div>

        </div>

        <div className="strategic-insight">

            <h3>Leitura da concentração temporal</h3>

            <p>
                {leadingDays.length === 1
                    ? `${leadingDays[0]} apresenta a maior concentração semanal, reunindo ${leadingDayCount} alertas, correspondentes a 
                    ${formatPercentage(leadingDayPercentage)} dos registros considerados.` : `${leadingDays.join(', ')} apresentam a 
                    mesma concentração máxima semanal, com ${leadingDayCount} alertas em cada dia.`}

                {' '}

                {peaks.length === 1
                    ? `A faixa de maior incidência ocorre em ${days[peak[1]]}, entre ${visibleHours[peak[0]]}, com ${maximum} alertas 
                    registrados.` : `Foram identificadas ${peaks.length} faixas horárias com a mesma concentração máxima de alertas.`}
            </p>

            <p>
                A distribuição permite identificar padrões temporais nas movimentações sinalizadas, contribuindo para o
                aprofundamento das investigações e para a organização do acompanhamento preventivo.
            </p>

            <p>
                A análise considera {validAlerts} dos {alerts.length} {' '}alertas recuperados, agrupados em intervalos de
                duas horas. A concentração observada não representa uma taxa de fraude por horário, pois não considera a
                totalidade das movimentações realizadas em cada intervalo.
            </p>

        </div>

    </>;
}