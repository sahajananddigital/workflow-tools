import { useEffect, useState } from 'react';
import { Spinner } from '@wordpress/components';
import { WorkspaceShell } from './components/WorkspaceShell';
import type { ModuleId } from './types/workspace';
import { useAuth } from './features/auth/AuthContext';
import { LoginForm } from './features/auth/LoginForm';
import { Dashboard } from './features/spreadsheet/Dashboard';
import HomeModule from './modules/home/HomeModule';
import HrModule from './modules/hr/HrModule';
import EstimatorModule from './modules/estimator/EstimatorModule';
import SmsModule from './modules/sms/SmsModule';
import WhatsappModule from './modules/whatsapp/WhatsappModule';
import InvitationModule from './modules/invitation/InvitationModule';

const MODULE_ALIASES: Record<string, ModuleId> = {
    home: 'home',
    'bulk-product-updater': 'bulk-product-updater',
    bpu: 'bulk-product-updater',
    hr: 'hr',
    'hr-management': 'hr',
    'hr-management-static-website': 'hr',
    estimator: 'estimator',
    'project-cost-estimator': 'estimator',
    sms: 'sms',
    'send-bulk-sms': 'sms',
    whatsapp: 'whatsapp',
    'send-bulk-whatsapp': 'whatsapp',
    invitation: 'invitation',
};

const resolveInitialModule = (): ModuleId => {
    if (typeof window === 'undefined') return 'home';
    const params = new URLSearchParams(window.location.search);
    if (params.get('playground') === '1') {
        return 'bulk-product-updater';
    }
    const paramVal = params.get('module')?.toLowerCase() || '';
    if (paramVal && MODULE_ALIASES[paramVal]) {
        return MODULE_ALIASES[paramVal];
    }
    const hashVal = window.location.hash.replace(/^#\/?/, '').toLowerCase();
    if (hashVal && MODULE_ALIASES[hashVal]) {
        return MODULE_ALIASES[hashVal];
    }
    return 'home';
};

function BulkProductUpdaterView() {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '0.5rem' }}>
                <Spinner />
                <span>Loading...</span>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <LoginForm />;
    }

    return <Dashboard />;
}

function App() {
    const [activeModule, setActiveModule] = useState<ModuleId>(() => resolveInitialModule());

    useEffect(() => {
        const onPopState = () => {
            setActiveModule(resolveInitialModule());
        };
        window.addEventListener('popstate', onPopState);
        window.addEventListener('hashchange', onPopState);
        return () => {
            window.removeEventListener('popstate', onPopState);
            window.removeEventListener('hashchange', onPopState);
        };
    }, []);

    const handleSelectModule = (nextModule: ModuleId) => {
        setActiveModule(nextModule);
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            if (nextModule === 'home') {
                url.searchParams.delete('module');
                url.searchParams.delete('playground');
            } else {
                url.searchParams.set('module', nextModule);
            }
            window.history.replaceState({}, '', url.toString());
        }
    };

    return (
        <WorkspaceShell activeModule={activeModule} onSelectModule={handleSelectModule}>
            {activeModule === 'home' && <HomeModule onSelectModule={handleSelectModule} />}
            {activeModule === 'bulk-product-updater' && <BulkProductUpdaterView />}
            {activeModule === 'hr' && <HrModule />}
            {activeModule === 'estimator' && <EstimatorModule />}
            {activeModule === 'sms' && <SmsModule />}
            {activeModule === 'whatsapp' && <WhatsappModule />}
            {activeModule === 'invitation' && <InvitationModule />}
        </WorkspaceShell>
    );
}

export default App;
