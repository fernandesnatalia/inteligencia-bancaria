type KpiCardProps = {
    label: string;
    value: string;
    description?: string;
    unit?: string;
    accent?: 'mint' | 'lime' | 'danger' | 'neutral';
};

export function KpiCard({
                            label,
                            value,
                            description,
                            unit,
                            accent = 'neutral',
                        }: KpiCardProps) {
    return <article className={`analytics-kpi kpi-${accent}`}>

    <span className="analytics-kpi-label">
      {label}
    </span>

        <div className="analytics-kpi-value">
            <strong>{value}</strong>
            {unit && <span>{unit}</span>}
        </div>

        {description &&
            <p className="analytics-kpi-description">
                {description}
            </p>
        }

    </article>;
}