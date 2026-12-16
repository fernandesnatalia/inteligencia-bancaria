import { BaseChart, chartColors } from './BaseChart';

type FraudHeatmapChartProps = { alerts: { dataHoraTransacao: string; }[]; };

export function FraudHeatmapChart({
                                      alerts,
                                  }: FraudHeatmapChartProps) {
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

    return <>

        <BaseChart
            height={300}
            option={{
                aria: {
                    enabled: true,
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
                        fontSize: 11,
                        interval: 0,
                        rotate: 10,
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
                        fontSize: 14,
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
                        fontSize: 12,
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
                        fontSize: 11,
                        color: '#ffffff',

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
                            borderColor: '#edf2ef',
                            borderWidth: 2,
                        },
                    },
                }],
            }}
        />

        <div className="financial-analysis-summary">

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

        <p className="live-caption">
            A concentração de alertas não representa uma taxa de fraude.
            A análise considera os horários registrados nas transações
            sinalizadas, agrupados em intervalos de duas horas.
        </p>

    </>;
}