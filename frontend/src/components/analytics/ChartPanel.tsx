import type { ReactNode } from 'react';
import { Panel } from '../../ui';

type ChartPanelProps = {
    title: string;
    subtitle?: string;
    children: ReactNode;
    action?: ReactNode;
    description?: string;
};

export function ChartPanel({
                               title,
                               subtitle,
                               children,
                               action,
                               description,
                           }: ChartPanelProps) {
    return <Panel
        title={title}
        subtitle={subtitle}
        action={action}
        className="analytics-chart-panel"
    >

        <div className="analytics-chart-content">
            {children}
        </div>

        {description &&
            <p className="analytics-chart-description">
                {description}
            </p>
        }

    </Panel>;
}