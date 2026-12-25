import React, { useState } from 'react';
import { Card, CardBody, TabPanel } from '@wordpress/components';
import { useSqlite } from '../../db/SqliteContext';
import Dashboard from './Dashboard';
import ContactManager from './ContactManager';
import CampaignEditor from './CampaignEditor';
import Warmer from './Warmer';

const WA_TABS = [
    { name: 'overview', title: 'Overview' },
    { name: 'contacts', title: 'Contacts' },
    { name: 'campaign', title: 'Campaign Editor' },
    { name: 'warmer', title: 'Account Warmer' },
];

export const WhatsappModule: React.FC = () => {
    const { revision } = useSqlite();
    const [activeTab, setActiveTab] = useState('overview');

    return (
        <main className="app-main wide">
            <Card>
                <TabPanel
                    tabs={WA_TABS}
                    initialTabName={activeTab}
                    onSelect={setActiveTab}
                    key={`${activeTab}-${revision}`}
                >
                    {(tab) => (
                        <CardBody>
                            {tab.name === 'overview' && <Dashboard onNavigateTab={setActiveTab} />}
                            {tab.name === 'contacts' && <ContactManager />}
                            {tab.name === 'campaign' && <CampaignEditor />}
                            {tab.name === 'warmer' && <Warmer />}
                        </CardBody>
                    )}
                </TabPanel>
            </Card>
        </main>
    );
};

export default WhatsappModule;
