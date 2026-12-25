import React from 'react';
import { Button, Card, CardBody, CardHeader, Notice } from '@wordpress/components';
import { PageHeader } from '../../components/PageHeader';

export default function Warmer() {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <PageHeader
                title="Account Warmer"
                description="Build account trust gradually with natural two-way messaging habits."
                badge="Beta"
            />

            <div className="wa-two-col">
                <Card>
                    <CardHeader>
                        <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Best Practices</h2>
                    </CardHeader>
                    <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        <p style={{ color: 'var(--wpds-color-fg-secondary)' }}>
                            WhatsApp monitors sudden outbound spikes. Warming gradually increases activity
                            and encourages two-way conversations with known contacts.
                        </p>
                        <ul style={{ paddingLeft: '1.25rem', color: 'var(--wpds-color-fg-secondary)' }}>
                            <li>Start with 10-20 messages per day.</li>
                            <li>Engage in real replies with trusted numbers.</li>
                            <li>Increase daily volume gradually by 10-20%.</li>
                        </ul>
                    </CardBody>
                </Card>

                <Card>
                    <CardHeader>
                        <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Automated Warmer</h2>
                    </CardHeader>
                    <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <Notice status="info" isDismissible={false}>
                            Automated safe-list warmups are currently in development.
                        </Notice>
                        <Button variant="primary" disabled>
                            Start Warming (Coming Soon)
                        </Button>
                    </CardBody>
                </Card>
            </div>
        </div>
    );
}
