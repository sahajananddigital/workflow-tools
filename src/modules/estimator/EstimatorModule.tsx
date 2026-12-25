import React, { useMemo, useState } from 'react';
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    CheckboxControl,
    Notice,
    SelectControl,
    TextControl,
} from '@wordpress/components';
import { Calculator, Download, Plus, Trash2, Upload } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { Modal } from '../../components/Modal';
import { useSqlite } from '../../db/SqliteContext';
import {
    sqliteWorkspace,
    type EstimatorFeature,
    type EstimatorProject,
} from '../../db/sqliteWorkspace';

const PHASE_OPTIONS = [
    { label: 'Discovery & Architecture', value: 'Discovery' },
    { label: 'UI/UX Design', value: 'Design' },
    { label: 'Development', value: 'Development' },
    { label: 'QA & Testing', value: 'QA' },
    { label: 'Deployment & DevOps', value: 'DevOps' },
];

const CURRENCY_OPTIONS = [
    { label: 'INR (₹)', value: 'INR' },
    { label: 'USD ($)', value: 'USD' },
];

export const EstimatorModule: React.FC = () => {
    const { ready, revision } = useSqlite();
    const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
    const [refreshTick, setRefreshTick] = useState(0);
    const [notice, setNotice] = useState<{ status: 'success' | 'error'; message: string } | null>(null);
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    // New Project Modal Form
    const [newName, setNewName] = useState('');
    const [newClient, setNewClient] = useState('');
    const [newRate, setNewRate] = useState('1500');
    const [newBuffer, setNewBuffer] = useState('1.2');
    const [newCurrency, setNewCurrency] = useState<'INR' | 'USD'>('INR');
    const [newGst, setNewGst] = useState(true);

    // New Feature Form
    const [featName, setFeatName] = useState('');
    const [featHours, setFeatHours] = useState('8');
    const [featMultiplier, setFeatMultiplier] = useState('1');
    const [featPhase, setFeatPhase] = useState('Development');

    const projects = useMemo(() => {
        if (!ready && !sqliteWorkspace.isReady()) return [];
        void revision;
        void refreshTick;
        return sqliteWorkspace.getProjects();
    }, [ready, revision, refreshTick]);

    const activeProject: EstimatorProject | null = useMemo(() => {
        if (projects.length === 0) return null;
        return projects.find((p) => p.id === selectedProjectId) ?? projects[0];
    }, [projects, selectedProjectId]);

    const features: EstimatorFeature[] = useMemo(() => {
        if (!activeProject || (!ready && !sqliteWorkspace.isReady())) return [];
        void revision;
        void refreshTick;
        return sqliteWorkspace.getProjectFeatures(activeProject.id);
    }, [activeProject, ready, revision, refreshTick]);

    const totals = useMemo(() => {
        if (!activeProject) return { totalHours: 0, subtotal: 0, gst: 0, grandTotal: 0 };
        const totalHours = features.reduce((sum, f) => sum + Number(f.hours) * Number(f.multiplier), 0);
        const rawSubtotal = totalHours * Number(activeProject.base_rate) * Number(activeProject.volatility_buffer);
        const gst = activeProject.include_gst ? rawSubtotal * 0.18 : 0;
        return {
            totalHours: Number(totalHours.toFixed(1)),
            subtotal: Math.round(rawSubtotal),
            gst: Math.round(gst),
            grandTotal: Math.round(rawSubtotal + gst),
        };
    }, [activeProject, features]);

    const formatMoney = (val: number, currency: 'INR' | 'USD') =>
        new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
            style: 'currency',
            currency,
            maximumFractionDigits: 0,
        }).format(val);

    const handleCreateProject = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim()) return;
        const id = sqliteWorkspace.addProject({
            name: newName.trim(),
            client: newClient.trim() || 'Internal / Client',
            base_rate: Number(newRate) || 1500,
            volatility_buffer: Number(newBuffer) || 1.2,
            currency: newCurrency,
            include_gst: newGst,
        });
        setSelectedProjectId(id);
        setNewName('');
        setNewClient('');
        setIsCreateOpen(false);
        setRefreshTick((t) => t + 1);
        setNotice({ status: 'success', message: 'Project estimate created in SQLite workspace.' });
    };

    const handleAddFeature = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeProject || !featName.trim()) return;
        sqliteWorkspace.addFeature({
            project_id: activeProject.id,
            name: featName.trim(),
            hours: Math.max(0.5, Number(featHours) || 1),
            multiplier: Math.max(0.5, Number(featMultiplier) || 1),
            phase: featPhase,
        });
        setFeatName('');
        setFeatHours('8');
        setFeatMultiplier('1');
        setRefreshTick((t) => t + 1);
    };

    const handleExportJson = () => {
        const payload = {
            exportedAt: new Date().toISOString(),
            projects: sqliteWorkspace.getProjects(),
            features: sqliteWorkspace.getProjects().flatMap((p) => sqliteWorkspace.getProjectFeatures(p.id)),
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cost-estimates-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const parsed = JSON.parse(await file.text()) as {
                projects?: EstimatorProject[];
                features?: EstimatorFeature[];
            };
            const idMap = new Map<number, number>();
            for (const p of parsed.projects || []) {
                const newId = sqliteWorkspace.addProject({
                    name: p.name,
                    client: p.client,
                    base_rate: Number(p.base_rate) || 1500,
                    volatility_buffer: Number(p.volatility_buffer) || 1.2,
                    currency: p.currency === 'USD' ? 'USD' : 'INR',
                    include_gst: Boolean(p.include_gst),
                });
                idMap.set(p.id, newId);
            }
            for (const f of parsed.features || []) {
                const mappedProjectId = idMap.get(f.project_id);
                if (mappedProjectId) {
                    sqliteWorkspace.addFeature({
                        project_id: mappedProjectId,
                        name: f.name,
                        hours: Number(f.hours) || 1,
                        multiplier: Number(f.multiplier) || 1,
                        phase: f.phase || 'Development',
                    });
                }
            }
            setRefreshTick((t) => t + 1);
            setNotice({ status: 'success', message: 'Imported JSON project estimates into SQLite.' });
        } catch (err) {
            setNotice({
                status: 'error',
                message: `Failed to import JSON: ${err instanceof Error ? err.message : String(err)}`,
            });
        } finally {
            e.target.value = '';
        }
    };

    return (
        <main className="app-main wide">
            <PageHeader
                title="Project Cost Estimator"
                description="Break down software deliverables, apply risk buffers and GST, and save estimates directly in your SQLite workspace."
                badge={`${projects.length} Projects`}
                actions={
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <label style={{ display: 'inline-flex' }}>
                            <Button
                                variant="secondary"
                                onClick={() => {
                                    const el = document.getElementById('estimator-json-import');
                                    el?.click();
                                }}
                            >
                                <Upload size={14} /> Import JSON
                            </Button>
                            <input
                                id="estimator-json-import"
                                type="file"
                                accept=".json"
                                onChange={(e) => void handleImportJson(e)}
                                style={{ display: 'none' }}
                            />
                        </label>
                        <Button variant="secondary" onClick={handleExportJson}>
                            <Download size={14} /> Export JSON
                        </Button>
                        <Button variant="primary" onClick={() => setIsCreateOpen(true)}>
                            <Plus size={15} /> New Project
                        </Button>
                    </div>
                }
            />

            {notice && (
                <div style={{ marginBottom: '1rem' }}>
                    <Notice status={notice.status} onRemove={() => setNotice(null)}>
                        {notice.message}
                    </Notice>
                </div>
            )}

            <div className="estimator-layout">
                <Card>
                    <CardHeader>
                        <h2 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Saved Projects</h2>
                    </CardHeader>
                    <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {projects.length === 0 ? (
                            <div style={{ fontSize: '0.85rem', color: 'var(--wpds-color-fg-muted)' }}>
                                No project estimates yet. Click <strong>New Project</strong> to begin.
                            </div>
                        ) : (
                            projects.map((p) => {
                                const selected = activeProject?.id === p.id;
                                return (
                                    <div
                                        key={p.id}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            gap: '0.4rem',
                                            padding: '0.5rem 0.6rem',
                                            borderRadius: '8px',
                                            border: `1px solid ${selected ? '#93c5fd' : 'var(--wpds-color-border-subtle)'}`,
                                            background: selected ? '#eff6ff' : '#ffffff',
                                        }}
                                    >
                                        <Button
                                            variant="tertiary"
                                            size="compact"
                                            onClick={() => setSelectedProjectId(p.id)}
                                            style={{ flex: 1, justifyContent: 'flex-start', textAlign: 'left' }}
                                        >
                                            <div>
                                                <div style={{ fontWeight: 600 }}>{p.name}</div>
                                                <div style={{ fontSize: '0.75rem', color: 'var(--wpds-color-fg-muted)' }}>
                                                    {p.client}
                                                </div>
                                            </div>
                                        </Button>
                                        <Button
                                            variant="tertiary"
                                            isDestructive
                                            size="compact"
                                            aria-label={`Delete ${p.name}`}
                                            onClick={() => {
                                                sqliteWorkspace.deleteProject(p.id);
                                                if (selectedProjectId === p.id) setSelectedProjectId(null);
                                                setRefreshTick((t) => t + 1);
                                            }}
                                        >
                                            <Trash2 size={14} />
                                        </Button>
                                    </div>
                                );
                            })
                        )}
                    </CardBody>
                </Card>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {!activeProject ? (
                        <Card>
                            <CardBody style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
                                <Calculator size={36} color="var(--wpds-color-bg-interactive-brand)" />
                                <h2 style={{ marginTop: '0.75rem', fontSize: '1.1rem' }}>
                                    Create your first project estimate
                                </h2>
                                <p style={{ color: 'var(--wpds-color-fg-secondary)', marginTop: '0.35rem', marginBottom: '1rem' }}>
                                    Define hourly rates, contingency volatility buffers, GST, and phase deliverables.
                                </p>
                                <Button variant="primary" onClick={() => setIsCreateOpen(true)}>
                                    <Plus size={15} /> Create Project
                                </Button>
                            </CardBody>
                        </Card>
                    ) : (
                        <>
                            <div className="wpds-stat-grid" style={{ marginBottom: 0 }}>
                                <Card>
                                    <CardBody>
                                        <div className="wpds-stat-label">Weighted Hours</div>
                                        <div className="wpds-stat-value">{totals.totalHours} hrs</div>
                                    </CardBody>
                                </Card>
                                <Card>
                                    <CardBody>
                                        <div className="wpds-stat-label">Subtotal (with buffer)</div>
                                        <div className="wpds-stat-value">
                                            {formatMoney(totals.subtotal, activeProject.currency)}
                                        </div>
                                    </CardBody>
                                </Card>
                                <Card>
                                    <CardBody>
                                        <div className="wpds-stat-label">
                                            Grand Total {activeProject.include_gst ? '(incl. 18% GST)' : '(ex. GST)'}
                                        </div>
                                        <div className="wpds-stat-value" style={{ color: 'var(--wpds-color-bg-interactive-brand)' }}>
                                            {formatMoney(totals.grandTotal, activeProject.currency)}
                                        </div>
                                    </CardBody>
                                </Card>
                            </div>

                            <Card>
                                <CardHeader>
                                    <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>
                                        Rate & Tax Settings — {activeProject.name}
                                    </h2>
                                </CardHeader>
                                <CardBody>
                                    <div className="hr-form-grid">
                                        <TextControl
                                            label="Hourly Rate"
                                            type="number"
                                            value={String(activeProject.base_rate)}
                                            onChange={(val) => {
                                                sqliteWorkspace.updateProject(activeProject.id, {
                                                    base_rate: Number(val) || 0,
                                                });
                                                setRefreshTick((t) => t + 1);
                                            }}
                                            __nextHasNoMarginBottom
                                        />
                                        <TextControl
                                            label="Risk Buffer Multiplier"
                                            type="number"
                                            step="0.05"
                                            value={String(activeProject.volatility_buffer)}
                                            onChange={(val) => {
                                                sqliteWorkspace.updateProject(activeProject.id, {
                                                    volatility_buffer: Number(val) || 1,
                                                });
                                                setRefreshTick((t) => t + 1);
                                            }}
                                            __nextHasNoMarginBottom
                                        />
                                        <SelectControl<string>
                                            label="Currency"
                                            value={activeProject.currency}
                                            options={CURRENCY_OPTIONS}
                                            onChange={(val) => {
                                                sqliteWorkspace.updateProject(activeProject.id, {
                                                    currency: val === 'USD' ? 'USD' : 'INR',
                                                });
                                                setRefreshTick((t) => t + 1);
                                            }}
                                            __nextHasNoMarginBottom
                                        />
                                        <div style={{ display: 'flex', alignItems: 'center', paddingTop: '1.2rem' }}>
                                            <CheckboxControl
                                                label="Include 18% GST"
                                                checked={activeProject.include_gst}
                                                onChange={(checked) => {
                                                    sqliteWorkspace.updateProject(activeProject.id, {
                                                        include_gst: checked,
                                                    });
                                                    setRefreshTick((t) => t + 1);
                                                }}
                                                __nextHasNoMarginBottom
                                            />
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Feature Breakdown</h2>
                                </CardHeader>
                                <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                    <form onSubmit={handleAddFeature} className="hr-form-grid" style={{ alignItems: 'end' }}>
                                        <TextControl
                                            label="Feature / Deliverable"
                                            value={featName}
                                            onChange={setFeatName}
                                            placeholder="e.g. Payment Gateway Integration"
                                            required
                                            __nextHasNoMarginBottom
                                        />
                                        <SelectControl<string>
                                            label="Phase"
                                            value={featPhase}
                                            options={PHASE_OPTIONS}
                                            onChange={setFeatPhase}
                                            __nextHasNoMarginBottom
                                        />
                                        <TextControl
                                            label="Hours"
                                            type="number"
                                            step="0.5"
                                            value={featHours}
                                            onChange={setFeatHours}
                                            __nextHasNoMarginBottom
                                        />
                                        <TextControl
                                            label="Complexity Multiplier"
                                            type="number"
                                            step="0.1"
                                            value={featMultiplier}
                                            onChange={setFeatMultiplier}
                                            __nextHasNoMarginBottom
                                        />
                                        <div>
                                            <Button variant="primary" type="submit">
                                                <Plus size={14} /> Add Feature
                                            </Button>
                                        </div>
                                    </form>

                                    <div className="wpds-table-wrap">
                                        <table className="wpds-table">
                                            <thead>
                                                <tr>
                                                    <th>Feature</th>
                                                    <th>Phase</th>
                                                    <th>Base Hrs</th>
                                                    <th>Multiplier</th>
                                                    <th>Weighted Hrs</th>
                                                    <th>Est. Cost</th>
                                                    <th>Action</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {features.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={7} style={{ textAlign: 'center', color: 'var(--wpds-color-fg-muted)' }}>
                                                            Add deliverables above to calculate project cost.
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    features.map((f) => {
                                                        const weighted = Number(f.hours) * Number(f.multiplier);
                                                        const cost =
                                                            weighted *
                                                            Number(activeProject.base_rate) *
                                                            Number(activeProject.volatility_buffer);
                                                        return (
                                                            <tr key={f.id}>
                                                                <td><strong>{f.name}</strong></td>
                                                                <td><span className="wpds-badge">{f.phase}</span></td>
                                                                <td>{f.hours}</td>
                                                                <td>{f.multiplier}x</td>
                                                                <td>{weighted.toFixed(1)}</td>
                                                                <td>{formatMoney(Math.round(cost), activeProject.currency)}</td>
                                                                <td>
                                                                    <Button
                                                                        variant="tertiary"
                                                                        isDestructive
                                                                        size="compact"
                                                                        onClick={() => {
                                                                            sqliteWorkspace.deleteFeature(f.id);
                                                                            setRefreshTick((t) => t + 1);
                                                                        }}
                                                                    >
                                                                        Remove
                                                                    </Button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardBody>
                            </Card>
                        </>
                    )}
                </div>
            </div>

            <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="New Project Estimate">
                <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', minWidth: '340px' }}>
                    <TextControl
                        label="Project Name"
                        value={newName}
                        onChange={setNewName}
                        placeholder="e.g. Storefront Redesign"
                        required
                        __nextHasNoMarginBottom
                    />
                    <TextControl
                        label="Client Name"
                        value={newClient}
                        onChange={setNewClient}
                        placeholder="e.g. Acme Corp"
                        __nextHasNoMarginBottom
                    />
                    <div className="hr-form-grid">
                        <TextControl
                            label="Hourly Rate"
                            type="number"
                            value={newRate}
                            onChange={setNewRate}
                            __nextHasNoMarginBottom
                        />
                        <TextControl
                            label="Risk Buffer"
                            type="number"
                            step="0.05"
                            value={newBuffer}
                            onChange={setNewBuffer}
                            __nextHasNoMarginBottom
                        />
                    </div>
                    <SelectControl<string>
                        label="Currency"
                        value={newCurrency}
                        options={CURRENCY_OPTIONS}
                        onChange={(v) => setNewCurrency(v === 'USD' ? 'USD' : 'INR')}
                        __nextHasNoMarginBottom
                    />
                    <CheckboxControl
                        label="Include 18% GST"
                        checked={newGst}
                        onChange={setNewGst}
                        __nextHasNoMarginBottom
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                        <Button variant="secondary" onClick={() => setIsCreateOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="primary" type="submit">
                            Create Project
                        </Button>
                    </div>
                </form>
            </Modal>
        </main>
    );
};

export default EstimatorModule;
