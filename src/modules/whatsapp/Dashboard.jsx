import React, { useState } from 'react';
import { Button, Card, CardBody, CardHeader, Notice } from '@wordpress/components';
import { PageHeader } from '../../components/PageHeader';
import { getCampaignState, getContacts } from './waSqliteBridge';

export default function Dashboard({ onNavigateTab }) {
    const [contactsCount] = useState(() => getContacts().length);
    const [savedCampaign] = useState(() => getCampaignState());
    const openwaUrl = savedCampaign?.openwa?.baseUrl || 'http://localhost:8002';
    const openwaFlavor =
        savedCampaign?.openwa?.apiFlavor === 'session-v2' ? 'Multi-Session API' : 'Easy API';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <PageHeader
                title="WhatsApp Outreach Dashboard"
                description="Import contacts, compose Spintax templates, and dispatch directly via OpenWA (@open-wa/wa-automate) HTTP REST API."
                badge={`OpenWA ${openwaFlavor}`}
                actions={
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Button variant="secondary" onClick={() => onNavigateTab('contacts')}>
                            Manage Contacts
                        </Button>
                        <Button variant="primary" onClick={() => onNavigateTab('campaign')}>
                            New Campaign
                        </Button>
                    </div>
                }
            />

            <div className="wpds-stat-grid">
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">Total Contacts</div>
                        <div className="wpds-stat-value">{contactsCount}</div>
                    </CardBody>
                </Card>
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">OpenWA Endpoint</div>
                        <div className="wpds-stat-value" style={{ fontSize: '1.05rem', wordBreak: 'break-all' }}>
                            {openwaUrl}
                        </div>
                    </CardBody>
                </Card>
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">Anti-Ban Protection</div>
                        <div className="wpds-stat-value" style={{ color: '#047857' }}>
                            Active
                        </div>
                    </CardBody>
                </Card>
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">API Spec</div>
                        <div className="wpds-stat-value" style={{ fontSize: '1.1rem' }}>
                            {openwaFlavor}
                        </div>
                    </CardBody>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>OpenWA Quick Start Workflow</h2>
                </CardHeader>
                <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    <Notice status="info" isDismissible={false}>
                        Contacts and campaign configs are stored locally in SQLite. Start your OpenWA
                        server with CORS enabled (for example{' '}
                        <code>npx @open-wa/wa-automate -p 8002 --cors</code>) and dispatch via{' '}
                        <code>/sendText</code>, <code>/sendImage</code>, or{' '}
                        <code>/api/sessions/&#123;id&#125;/messages/*</code>.
                    </Notice>
                    <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <Button variant="primary" onClick={() => onNavigateTab('contacts')}>
                            Step 1: Import Contacts
                        </Button>
                        <Button variant="secondary" onClick={() => onNavigateTab('campaign')}>
                            Step 2: Launch Campaign
                        </Button>
                        <Button variant="tertiary" onClick={() => onNavigateTab('warmer')}>
                            Account Warmer Guide
                        </Button>
                    </div>
                </CardBody>
            </Card>
        </div>
    );
}
