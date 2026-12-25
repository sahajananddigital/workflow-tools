import React, { useEffect, useRef, useState } from 'react';
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    SelectControl,
    TextControl,
    TextareaControl,
} from '@wordpress/components';
import { Download, ImagePlus, RotateCcw, Sparkles } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { sqliteWorkspace } from '../../db/sqliteWorkspace';
import {
    INVITATION_SIZES,
    INVITATION_TEMPLATES,
    renderInvitationCanvas,
    type InvitationConfig,
    type InvitationSizeId,
    type InvitationTemplateId,
} from './invitationRenderer';

const INVITATION_DRAFT_KEY = 'invitation_draft_config';

const buildDefaultConfig = (template: InvitationTemplateId = 'corporate-event'): InvitationConfig => {
    const preset = INVITATION_TEMPLATES[template];
    return {
        template,
        size: 'story',
        accentColor: preset.accentColor,
        fontFamily: 'Inter, Noto Serif Gujarati, sans-serif',
        title: preset.defaults.title || 'Event Title',
        subtitle: preset.defaults.subtitle || '',
        date: preset.defaults.date || '',
        time: preset.defaults.time || '',
        host: preset.defaults.host || '',
        venue: preset.defaults.venue || '',
        note: preset.defaults.note || '',
        audience: preset.defaults.audience || '',
        customBgUrl: null,
    };
};

const TEMPLATE_OPTIONS = Object.entries(INVITATION_TEMPLATES).map(([id, meta]) => ({
    label: meta.label,
    value: id,
}));

const SIZE_OPTIONS = Object.entries(INVITATION_SIZES).map(([id, meta]) => ({
    label: meta.label,
    value: id,
}));

export const InvitationModule: React.FC = () => {
    const [config, setConfig] = useState<InvitationConfig>(() => buildDefaultConfig('corporate-event'));
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const loadDraft = () => {
            if (!sqliteWorkspace.isReady()) return;
            const raw = sqliteWorkspace.getSetting(INVITATION_DRAFT_KEY);
            if (!raw) return;
            try {
                const parsed = JSON.parse(raw) as InvitationConfig;
                if (parsed && parsed.template && INVITATION_TEMPLATES[parsed.template]) {
                    setConfig(parsed);
                }
            } catch {
                // Ignore malformed draft
            }
        };
        loadDraft();
        return sqliteWorkspace.subscribe(loadDraft);
    }, []);

    useEffect(() => {
        if (!canvasRef.current) return;
        void renderInvitationCanvas(canvasRef.current, config, config.fontFamily);
    }, [config]);

    const updateConfig = (next: InvitationConfig) => {
        setConfig(next);
        if (sqliteWorkspace.isReady()) {
            const serializable = { ...next, customBgUrl: null };
            sqliteWorkspace.saveSetting(INVITATION_DRAFT_KEY, JSON.stringify(serializable));
        }
    };

    const handleTemplateChange = (nextTemplateId: string) => {
        const templateId = (
            nextTemplateId in INVITATION_TEMPLATES ? nextTemplateId : 'corporate-event'
        ) as InvitationTemplateId;
        const preset = INVITATION_TEMPLATES[templateId];
        updateConfig({
            ...config,
            template: templateId,
            accentColor: preset.accentColor,
            title: preset.defaults.title || config.title,
            subtitle: preset.defaults.subtitle || config.subtitle,
            date: preset.defaults.date || config.date,
            time: preset.defaults.time || config.time,
            host: preset.defaults.host || config.host,
            venue: preset.defaults.venue || config.venue,
            note: preset.defaults.note || config.note,
            audience: preset.defaults.audience || config.audience,
        });
    };

    const handleBackgroundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                setConfig((prev) => ({ ...prev, customBgUrl: reader.result as string }));
            }
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    const handleDownload = (format: 'png' | 'jpeg') => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
        const dataUrl = canvas.toDataURL(mime, 0.94);
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `invitation-${config.template}.${format === 'jpeg' ? 'jpg' : 'png'}`;
        a.click();
    };

    return (
        <main className="app-main wide">
            <PageHeader
                title="Invitation Card Maker"
                description="Choose an occasion template plan, customize typography and event details, or upload your own artwork — rendered live on HTML5 Canvas."
                badge="Canvas Export"
                actions={
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Button variant="secondary" onClick={() => handleDownload('jpeg')}>
                            <Download size={14} /> Download JPG
                        </Button>
                        <Button variant="primary" onClick={() => handleDownload('png')}>
                            <Download size={14} /> Download PNG
                        </Button>
                    </div>
                }
            />

            <div className="invitation-layout">
                <Card>
                    <CardHeader>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Card Designer</h2>
                            <Button
                                variant="tertiary"
                                size="compact"
                                onClick={() => updateConfig(buildDefaultConfig(config.template))}
                            >
                                <RotateCcw size={13} /> Reset Defaults
                            </Button>
                        </div>
                    </CardHeader>
                    <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                        <SelectControl<string>
                            label="Occasion / Template Plan"
                            value={config.template}
                            options={TEMPLATE_OPTIONS}
                            onChange={handleTemplateChange}
                            __nextHasNoMarginBottom
                        />

                        <SelectControl<string>
                            label="Export Dimensions"
                            value={config.size}
                            options={SIZE_OPTIONS}
                            onChange={(val) =>
                                updateConfig({ ...config, size: val as InvitationSizeId })
                            }
                            __nextHasNoMarginBottom
                        />

                        <div className="invitation-field-grid">
                            <TextControl
                                label="Event Title"
                                value={config.title}
                                onChange={(val) => updateConfig({ ...config, title: val })}
                                __nextHasNoMarginBottom
                            />
                            <TextControl
                                label="Accent Color (Hex)"
                                value={config.accentColor}
                                onChange={(val) => updateConfig({ ...config, accentColor: val })}
                                __nextHasNoMarginBottom
                            />
                        </div>

                        <TextareaControl
                            label="Subtitle / Welcome Line"
                            rows={2}
                            value={config.subtitle}
                            onChange={(val) => updateConfig({ ...config, subtitle: val })}
                            __nextHasNoMarginBottom
                        />

                        <div className="invitation-field-grid">
                            <TextControl
                                label="Date"
                                value={config.date}
                                onChange={(val) => updateConfig({ ...config, date: val })}
                                __nextHasNoMarginBottom
                            />
                            <TextControl
                                label="Time"
                                value={config.time}
                                onChange={(val) => updateConfig({ ...config, time: val })}
                                __nextHasNoMarginBottom
                            />
                        </div>

                        <TextControl
                            label="Hosted By"
                            value={config.host}
                            onChange={(val) => updateConfig({ ...config, host: val })}
                            __nextHasNoMarginBottom
                        />

                        <TextControl
                            label="Venue / Address"
                            value={config.venue}
                            onChange={(val) => updateConfig({ ...config, venue: val })}
                            __nextHasNoMarginBottom
                        />

                        <div className="invitation-field-grid">
                            <TextControl
                                label="Guest / Audience Note"
                                value={config.audience}
                                onChange={(val) => updateConfig({ ...config, audience: val })}
                                __nextHasNoMarginBottom
                            />
                            <TextControl
                                label="Footer / RSVP Note"
                                value={config.note}
                                onChange={(val) => updateConfig({ ...config, note: val })}
                                __nextHasNoMarginBottom
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                            <Button
                                variant="secondary"
                                onClick={() => {
                                    document.getElementById('invitation-bg-upload')?.click();
                                }}
                            >
                                <ImagePlus size={14} /> Upload Custom Background
                            </Button>
                            {config.customBgUrl && (
                                <Button
                                    variant="tertiary"
                                    isDestructive
                                    size="compact"
                                    onClick={() => updateConfig({ ...config, customBgUrl: null })}
                                >
                                    Clear Background
                                </Button>
                            )}
                            <input
                                id="invitation-bg-upload"
                                type="file"
                                accept="image/*"
                                onChange={handleBackgroundUpload}
                                style={{ display: 'none' }}
                            />
                        </div>
                    </CardBody>
                </Card>

                <Card>
                    <CardHeader>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            <Sparkles size={16} color="var(--wpds-color-bg-interactive-brand)" />
                            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Live Preview</h2>
                        </div>
                    </CardHeader>
                    <CardBody style={{ display: 'flex', justifyContent: 'center', background: '#f8fafc' }}>
                        <canvas
                            ref={canvasRef}
                            className="invitation-canvas"
                            aria-label="Live invitation card preview"
                        />
                    </CardBody>
                </Card>
            </div>
        </main>
    );
};

export default InvitationModule;
