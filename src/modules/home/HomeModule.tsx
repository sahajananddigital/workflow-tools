import React, { useMemo, useState } from 'react';
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    Notice,
    SearchControl,
} from '@wordpress/components';
import {
    ArrowRight,
    BookOpen,
    Calculator,
    CheckCircle2,
    Database,
    Download,
    FilePlus2,
    FolderOpen,
    Layers,
    MessageSquare,
    Play,
    Send,
    Sparkles,
    Users,
} from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { useSqlite } from '../../db/SqliteContext';
import { sqliteWorkspace } from '../../db/sqliteWorkspace';
import type { ModuleId } from '../../types/workspace';
import { getBaseUrl, getDocsUrl } from '../../utils/paths';

interface HomeModuleProps {
    onSelectModule: (id: ModuleId) => void;
}

type ModuleCategory = 'all' | 'commerce' | 'operations' | 'messaging' | 'creative';

interface ToolDefinition {
    id: ModuleId;
    category: Exclude<ModuleCategory, 'all'>;
    title: string;
    badge: string;
    summary: string;
    highlights: string[];
    ioSpec: string;
    sqliteTables: string[];
    docsPath?: string;
    icon: React.ReactNode;
}

const CATEGORY_FILTERS: { id: ModuleCategory; label: string }[] = [
    { id: 'all', label: 'All Modules (6)' },
    { id: 'commerce', label: 'E-Commerce' },
    { id: 'operations', label: 'HR & Estimating' },
    { id: 'messaging', label: 'Messaging & APIs' },
    { id: 'creative', label: 'Design & Export' },
];

const TOOLS: ToolDefinition[] = [
    {
        id: 'bulk-product-updater',
        category: 'commerce',
        title: 'Bulk Product Updater',
        badge: 'WooCommerce REST v3',
        summary:
            'High-speed spreadsheet workspace for inspecting and bulk editing store catalogs with offline product caching and edit audit logs.',
        highlights: [
            'Inline edit titles, SKUs, regular/sale prices, stock levels, and expanded product variations.',
            'Bulk status/stock updates, Rich Text description modal, Media library picker, and custom meta_data editor.',
            'Multi-store profile switcher with FOSSBilling licensing and an offline 24-item Playground mock store.',
        ],
        ioSpec: 'WooCommerce REST API · Playground Demo · FOSSBilling',
        sqliteTables: ['bpu_stores', 'bpu_products_cache', 'bpu_edit_log', 'settings'],
        docsPath: 'docs/guide/getting-started/',
        icon: <Layers size={20} color="#2563eb" />,
    },
    {
        id: 'hr',
        category: 'operations',
        title: 'HR & Payroll Studio',
        badge: 'Staff & Payroll',
        summary:
            'Client-side employee directory, monthly payslip generator, and templated offer letter studio persisted inside SQLite.',
        highlights: [
            'Searchable employee directory with add/edit forms, bank/PAN/UAN details, and bulk CSV import.',
            'Calculate salary components, record monthly payroll runs, and generate formatted PDF salary slips.',
            'Customizable company logo, address, email dispatch method, and Markdown-style offer letter PDFs.',
        ],
        ioSpec: 'CSV Import · jsPDF Salary Slips & Offer Letters · Mailto / Apps Script',
        sqliteTables: ['employees', 'payroll_history', 'settings'],
        docsPath: 'docs/guide/features/',
        icon: <Users size={20} color="#2563eb" />,
    },
    {
        id: 'estimator',
        category: 'operations',
        title: 'Project Cost Estimator',
        badge: 'Rates & GST',
        summary:
            'Software delivery & quotation calculator organized by engineering phases, hourly rates, contingency risk buffers, and GST.',
        highlights: [
            'Multi-project workspace tracking client names, base hourly rate, INR/USD currency, and 18% GST toggle.',
            'Phase-grouped deliverable rows across Discovery, Design, Development, QA, and DevOps with complexity multipliers.',
            'One-click JSON import/export so legacy JSON estimates move seamlessly into the shared SQLite workspace.',
        ],
        ioSpec: 'SQLite Live Edit · Portable JSON Import / Export',
        sqliteTables: ['projects', 'features'],
        docsPath: 'docs/guide/features/',
        icon: <Calculator size={20} color="#2563eb" />,
    },
    {
        id: 'sms',
        category: 'messaging',
        title: 'Bulk SMS Dispatcher',
        badge: 'HTTP SMS Gateway',
        summary:
            'Step-by-step SMS campaign broadcaster with spreadsheet merge fields, gateway credential storage, and rate-limited delivery.',
        highlights: [
            'Configurable HTTP API endpoint, Username/Password, Sender ID, Channel, Unicode DCS, and inter-message delay.',
            'Upload .xlsx, .xls, or .csv contact sheets and map phone columns cleanly.',
            'Insert {#column#} merge placeholders with live per-row preview and sent/error SQLite status tracking.',
        ],
        ioSpec: 'XLSX / XLS / CSV Upload · HTTP GET SMS Gateway',
        sqliteTables: ['sms_recipients', 'settings'],
        docsPath: 'docs/guide/features/',
        icon: <Send size={20} color="#2563eb" />,
    },
    {
        id: 'whatsapp',
        category: 'messaging',
        title: 'WhatsApp Bulk Sender',
        badge: 'OpenWA REST Spec',
        summary:
            'Programmatic WhatsApp broadcaster standardized on the @open-wa/wa-automate Easy API and Multi-Session HTTP REST specification.',
        highlights: [
            'Supports Easy API (POST /sendText, /sendImage with args payload) and Multi-Session (/api/sessions/{id}/messages/*).',
            'X-API-Key header authentication, POST /getHostNumber health check, and live request JSON inspector.',
            'Automatic @c.us / @g.us chat ID formatting, CSV/XLSX import, Spintax templates, and randomized anti-ban delays.',
        ],
        ioSpec: 'CSV / XLSX · OpenWA JSON REST + PNG/JPG Data URLs',
        sqliteTables: ['wa_contacts', 'settings'],
        docsPath: 'docs/guide/openwa-api/',
        icon: <MessageSquare size={20} color="#2563eb" />,
    },
    {
        id: 'invitation',
        category: 'creative',
        title: 'Invitation Card Maker',
        badge: 'HTML5 Canvas',
        summary:
            'Instant graphic invitation studio with selectable occasion plans, English + Gujarati webfont rendering, and high-res image downloads.',
        highlights: [
            'Four built-in occasion template plans (Conference, Celebration, Cultural Gathering, Minimalist) with custom accent hex.',
            'Three output presets: Story (1080×1920), Social Square (1080×1080), and Printable Card (1200×1600).',
            'Upload custom background artwork with overlay contrast scrim and export crisp PNG or JPG cards directly.',
        ],
        ioSpec: 'Custom Background Image · PNG / JPG Canvas Export',
        sqliteTables: ['settings'],
        docsPath: 'docs/guide/features/',
        icon: <Sparkles size={20} color="#2563eb" />,
    },
];

export const HomeModule: React.FC<HomeModuleProps> = ({ onSelectModule }) => {
    const { ready, dbName, revision, openFile, createFile, downloadBackup } = useSqlite();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<ModuleCategory>('all');

    const base = getBaseUrl();

    const stats = useMemo(() => {
        void revision;
        if (!ready && !sqliteWorkspace.isReady()) {
            return {
                stores: 0,
                cachedProducts: 0,
                editLogs: 0,
                employees: 0,
                projects: 0,
                smsRecipients: 0,
                waContacts: 0,
            };
        }
        return {
            stores: sqliteWorkspace.getSavedStores().length,
            cachedProducts: sqliteWorkspace.getCachedProductCount(),
            editLogs: sqliteWorkspace.getProductEditLogs(undefined, 1000).length,
            employees: sqliteWorkspace.getEmployees().length,
            projects: sqliteWorkspace.getProjects().length,
            smsRecipients: sqliteWorkspace.getSmsRecipients().length,
            waContacts: sqliteWorkspace.getWaContacts().length,
        };
    }, [ready, revision]);

    const getModuleLiveStatus = (id: ModuleId): string => {
        switch (id) {
            case 'bulk-product-updater':
                return `${stats.stores} stores · ${stats.cachedProducts} cached · ${stats.editLogs} edits`;
            case 'hr':
                return `${stats.employees} staff records`;
            case 'estimator':
                return `${stats.projects} saved projects`;
            case 'sms':
                return `${stats.smsRecipients} queued recipients`;
            case 'whatsapp':
                return `${stats.waContacts} contacts · OpenWA ready`;
            case 'invitation':
                return 'Live Canvas · SQLite draft sync';
            default:
                return 'Ready';
        }
    };

    const filteredTools = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return TOOLS.filter((tool) => {
            if (selectedCategory !== 'all' && tool.category !== selectedCategory) return false;
            if (!q) return true;
            return (
                tool.title.toLowerCase().includes(q) ||
                tool.badge.toLowerCase().includes(q) ||
                tool.summary.toLowerCase().includes(q) ||
                tool.highlights.some((h) => h.toLowerCase().includes(q)) ||
                tool.sqliteTables.some((t) => t.toLowerCase().includes(q))
            );
        });
    }, [searchQuery, selectedCategory]);

    return (
        <main className="app-main wide">
            <PageHeader
                title="Workflow Tools Gateway"
                description="Explore all six open-source modules, inspect what each tool stores in your shared SQLite workspace, and launch any workflow in one click."
                badge={ready ? dbName : 'Initializing SQLite'}
                actions={
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Button variant="secondary" href={getDocsUrl()}>
                            <BookOpen size={14} /> Full Documentation
                        </Button>
                        <Button variant="primary" href={`${base}?playground=1`}>
                            <Play size={14} /> Try Store Playground
                        </Button>
                    </div>
                }
            />

            <div className="wpds-stat-grid">
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">Saved Stores</div>
                        <div className="wpds-stat-value">{stats.stores}</div>
                    </CardBody>
                </Card>
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">Cached Products</div>
                        <div className="wpds-stat-value">{stats.cachedProducts}</div>
                    </CardBody>
                </Card>
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">Staff Records</div>
                        <div className="wpds-stat-value">{stats.employees}</div>
                    </CardBody>
                </Card>
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">Estimator Projects</div>
                        <div className="wpds-stat-value">{stats.projects}</div>
                    </CardBody>
                </Card>
                <Card>
                    <CardBody>
                        <div className="wpds-stat-label">SMS &amp; WA Contacts</div>
                        <div className="wpds-stat-value">{stats.smsRecipients + stats.waContacts}</div>
                    </CardBody>
                </Card>
            </div>

            <Card style={{ marginBottom: '1.5rem' }}>
                <CardHeader style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Database size={18} color="#2563eb" />
                        <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Unified Local SQLite Workspace</h2>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Button variant="secondary" size="compact" onClick={() => void openFile()}>
                            <FolderOpen size={13} /> Open .sqlite
                        </Button>
                        <Button variant="secondary" size="compact" onClick={() => void createFile()}>
                            <FilePlus2 size={13} /> New .sqlite
                        </Button>
                        <Button variant="secondary" size="compact" onClick={downloadBackup}>
                            <Download size={13} /> Export Backup
                        </Button>
                    </div>
                </CardHeader>
                <CardBody>
                    <Notice status="info" isDismissible={false}>
                        Zero setup gate: all six modules automatically read and write to your browser&apos;s
                        IndexedDB SQLite database (<strong>{dbName}</strong>). Open or export a <code>.sqlite</code>{' '}
                        file anytime to back up or move every module&apos;s data together.
                    </Notice>
                </CardBody>
            </Card>

            <div className="home-filter-bar">
                <div style={{ flex: '1 1 260px', maxWidth: '360px' }}>
                    <SearchControl
                        label="Filter modules"
                        placeholder="Search modules, APIs, formats, or SQLite tables..."
                        value={searchQuery}
                        onChange={setSearchQuery}
                        size="compact"
                        __nextHasNoMarginBottom
                    />
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {CATEGORY_FILTERS.map((cat) => (
                        <Button
                            key={cat.id}
                            variant={selectedCategory === cat.id ? 'primary' : 'secondary'}
                            size="compact"
                            onClick={() => setSelectedCategory(cat.id)}
                        >
                            {cat.label}
                        </Button>
                    ))}
                </div>
            </div>

            {filteredTools.length === 0 ? (
                <Card>
                    <CardBody style={{ textAlign: 'center', padding: '2rem' }}>
                        <p style={{ color: 'var(--wpds-color-fg-secondary)', marginBottom: '0.75rem' }}>
                            No modules match &ldquo;{searchQuery}&rdquo;.
                        </p>
                        <Button
                            variant="secondary"
                            onClick={() => {
                                setSearchQuery('');
                                setSelectedCategory('all');
                            }}
                        >
                            Show All 6 Modules
                        </Button>
                    </CardBody>
                </Card>
            ) : (
                <div className="home-gateway-grid">
                    {filteredTools.map((tool) => (
                        <Card key={tool.id}>
                            <CardHeader style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                                    {tool.icon}
                                    <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>{tool.title}</h2>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                                    <span className="wpds-badge is-brand">{tool.badge}</span>
                                    <span className="wpds-badge is-success">{getModuleLiveStatus(tool.id)}</span>
                                </div>
                            </CardHeader>
                            <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', justifyContent: 'space-between' }}>
                                <p style={{ color: 'var(--wpds-color-fg-secondary)', fontSize: '0.9rem' }}>
                                    {tool.summary}
                                </p>

                                <ul className="home-detail-list">
                                    {tool.highlights.map((item, idx) => (
                                        <li key={idx}>
                                            <CheckCircle2 size={15} color="#059669" style={{ flexShrink: 0, marginTop: '2px' }} />
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>

                                <div className="home-spec-box">
                                    <div>
                                        <span className="home-spec-label">Inputs &amp; Outputs:</span>{' '}
                                        <span>{tool.ioSpec}</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.35rem' }}>
                                        <span className="home-spec-label">SQLite Tables:</span>
                                        {tool.sqliteTables.map((tbl) => (
                                            <code key={tbl} className="home-table-chip">
                                                {tbl}
                                            </code>
                                        ))}
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                    <Button variant="primary" onClick={() => onSelectModule(tool.id)}>
                                        Open {tool.title} <ArrowRight size={14} />
                                    </Button>
                                    {tool.id === 'bulk-product-updater' && (
                                        <Button variant="secondary" href={`${base}?playground=1`}>
                                            <Play size={13} /> Live Playground
                                        </Button>
                                    )}
                                    {tool.docsPath && (
                                        <Button variant="tertiary" href={`${base}${tool.docsPath}`}>
                                            <BookOpen size={13} />{' '}
                                            {tool.id === 'whatsapp' ? 'OpenWA Spec' : 'Guide'}
                                        </Button>
                                    )}
                                </div>
                            </CardBody>
                        </Card>
                    ))}
                </div>
            )}
        </main>
    );
};

export default HomeModule;
