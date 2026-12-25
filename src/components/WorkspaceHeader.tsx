import React, { useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import {
    BookOpen,
    Calculator,
    Database,
    Download,
    FilePlus2,
    FolderOpen,
    Home,
    Layers,
    MessageSquare,
    Save,
    Send,
    Sparkles,
    Users,
} from 'lucide-react';
import { useSqlite } from '../db/SqliteContext';
import { getBaseUrl, getDocsUrl } from '../utils/paths';
import type { ModuleId, WorkspaceModuleMeta } from '../types/workspace';

const WORKSPACE_MODULES: WorkspaceModuleMeta[] = [
    {
        id: 'home',
        label: 'Home & Workspace Overview',
        shortLabel: 'Home',
        icon: <Home size={15} />,
    },
    {
        id: 'bulk-product-updater',
        label: 'Bulk Product Updater',
        shortLabel: 'Bulk Updater',
        icon: <Layers size={15} />,
    },
    {
        id: 'hr',
        label: 'HR & Payroll',
        shortLabel: 'HR & Payroll',
        icon: <Users size={15} />,
    },
    {
        id: 'estimator',
        label: 'Cost Estimator',
        shortLabel: 'Estimator',
        icon: <Calculator size={15} />,
    },
    {
        id: 'sms',
        label: 'Bulk SMS',
        shortLabel: 'Bulk SMS',
        icon: <Send size={15} />,
    },
    {
        id: 'whatsapp',
        label: 'Bulk WhatsApp',
        shortLabel: 'WhatsApp',
        icon: <MessageSquare size={15} />,
    },
    {
        id: 'invitation',
        label: 'Invitation Maker',
        shortLabel: 'Invitation',
        icon: <Sparkles size={15} />,
    },
];

interface WorkspaceHeaderProps {
    activeModule: ModuleId | 'docs';
    onSelectModule?: (id: ModuleId) => void;
}

export const WorkspaceHeader: React.FC<WorkspaceHeaderProps> = ({
    activeModule,
    onSelectModule,
}) => {
    const {
        ready,
        dbName,
        hasFileHandle,
        openFile,
        openFileObject,
        createFile,
        saveFile,
        downloadBackup,
    } = useSqlite();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [statusNote, setStatusNote] = useState<string>('');
    const base = getBaseUrl();

    const navigateModule = (id: ModuleId) => {
        if (onSelectModule) {
            onSelectModule(id);
            return;
        }
        if (typeof window !== 'undefined') {
            window.location.href = id === 'home' ? base : `${base}?module=${encodeURIComponent(id)}`;
        }
    };

    const handleOpenClick = async () => {
        if (typeof window !== 'undefined' && 'showOpenFilePicker' in window) {
            const res = await openFile();
            if (res.success) {
                setStatusNote(`Opened ${res.name}`);
            }
            return;
        }
        fileInputRef.current?.click();
    };

    const handleFallbackFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const res = await openFileObject(file);
        if (res.success) {
            setStatusNote(`Loaded ${res.name}`);
        }
        e.target.value = '';
    };

    const handleCreateClick = async () => {
        const res = await createFile();
        if (res.success) {
            setStatusNote(`Created ${res.name}`);
        }
    };

    const handleSaveClick = async () => {
        const res = await saveFile();
        if (res.success) {
            setStatusNote(`Saved to ${dbName}`);
        } else if (res.message) {
            setStatusNote(res.message);
        }
    };

    const isDocsActive = activeModule === 'docs';

    return (
        <div
            style={{
                background: '#ffffff',
                borderBottom: '1px solid var(--wpds-color-border-subtle)',
                position: 'sticky',
                top: 0,
                zIndex: 40,
            }}
        >
            <div
                style={{
                    maxWidth: '1440px',
                    margin: '0 auto',
                    padding: '0.55rem 1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    flexWrap: 'wrap',
                }}
            >
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        minWidth: 0,
                        flex: '1 1 auto',
                    }}
                >
                    <Button
                        variant="tertiary"
                        size="compact"
                        onClick={() => navigateModule('home')}
                        className="app-brand"
                        style={{ flexShrink: 0, padding: '0.2rem 0.4rem' }}
                    >
                        <Layers size={20} />
                        <span>Workflow Tools</span>
                    </Button>

                    <nav className="workspace-nav-scroll" aria-label="Workspace modules">
                        {WORKSPACE_MODULES.map((mod) => {
                            const isActive = mod.id === activeModule;
                            return (
                                <Button
                                    key={mod.id}
                                    variant={isActive ? 'secondary' : 'tertiary'}
                                    size="compact"
                                    onClick={() => navigateModule(mod.id)}
                                    className={`workspace-tab-btn${isActive ? ' is-active' : ''}`}
                                    aria-current={isActive ? 'page' : undefined}
                                >
                                    {mod.icon}
                                    <span>{mod.shortLabel}</span>
                                </Button>
                            );
                        })}
                        <a
                            href={getDocsUrl()}
                            className={`workspace-tab-btn${isDocsActive ? ' is-active' : ''}`}
                            aria-current={isDocsActive ? 'page' : undefined}
                            style={{ textDecoration: 'none' }}
                        >
                            <BookOpen size={15} />
                            <span>Docs</span>
                        </a>
                    </nav>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <span className="sqlite-pill" title="Unified Local SQLite Workspace">
                        <Database size={13} />
                        <span>{ready ? dbName : 'Initializing SQLite...'}</span>
                    </span>
                    {statusNote && (
                        <span style={{ fontSize: '0.76rem', color: '#166534', fontWeight: 500 }}>
                            {statusNote}
                        </span>
                    )}
                    <Button variant="secondary" size="compact" onClick={() => void handleOpenClick()}>
                        <FolderOpen size={13} /> Open .sqlite
                    </Button>
                    <Button variant="secondary" size="compact" onClick={() => void handleCreateClick()}>
                        <FilePlus2 size={13} /> New
                    </Button>
                    {hasFileHandle ? (
                        <Button variant="primary" size="compact" onClick={() => void handleSaveClick()}>
                            <Save size={13} /> Save
                        </Button>
                    ) : null}
                    <Button variant="secondary" size="compact" onClick={downloadBackup}>
                        <Download size={13} /> Export
                    </Button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".sqlite,.db"
                        onChange={(e) => void handleFallbackFileChange(e)}
                        style={{ display: 'none' }}
                    />
                </div>
            </div>
        </div>
    );
};
