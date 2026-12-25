import type { ReactNode } from 'react';

export interface PageHeaderProps {
    title: string;
    description?: string;
    badge?: string;
    actions?: ReactNode;
}

export function PageHeader({ title, description, badge, actions }: PageHeaderProps) {
    return (
        <section className="wpds-page-header">
            <div className="wpds-page-header-copy">
                <div className="wpds-page-title-row">
                    <h1>{title}</h1>
                    {badge ? <span className="wpds-badge is-brand">{badge}</span> : null}
                </div>
                {description ? <p className="wpds-page-subtitle">{description}</p> : null}
            </div>
            {actions ? <div className="wpds-page-actions">{actions}</div> : null}
        </section>
    );
}
