import React, { useEffect, useRef, useState } from 'react';
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    CheckboxControl,
    Notice,
    SelectControl,
    TextControl,
    TextareaControl,
} from '@wordpress/components';
import { Pause, Play, PlugZap } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { processMessage } from './messageProcessor';
import {
    DEFAULT_OPENWA_CONFIG,
    buildOpenWaRequest,
    checkOpenWaHealth,
    fileToDataUrl,
    sendOpenWaMessage,
    type OpenWaApiFlavor,
    type OpenWaConfig,
} from './openwaClient';
import { getCampaignState, getContacts, saveCampaignState } from './waSqliteBridge';

interface SavedCampaignPayload {
    message?: string;
    config?: {
        minDelay: number;
        maxDelay: number;
        appendRandomId: boolean;
        batchSize: number;
    };
    openwa?: OpenWaConfig;
    imageBase64?: string | null;
}

const API_FLAVOR_OPTIONS = [
    { label: 'OpenWA Easy API (/sendText, /sendImage)', value: 'easy-api' },
    { label: 'OpenWA Multi-Session (/api/sessions/{id}/messages/*)', value: 'session-v2' },
];

export default function CampaignEditor() {
    const [initialSaved] = useState<SavedCampaignPayload | null>(
        () => getCampaignState() as SavedCampaignPayload | null,
    );
    const [message, setMessage] = useState(
        () => initialSaved?.message || 'Hello {name}, how are you?',
    );
    const [contacts] = useState(() => getContacts());
    const [sending, setSending] = useState(false);
    const [image, setImage] = useState<File | null>(null);
    const [notice, setNotice] = useState<{ status: 'info' | 'warning' | 'success' | 'error'; message: string } | null>(null);
    const [progress, setProgress] = useState({ current: 0, total: 0, sent: 0, failed: 0 });
    const [testingConnection, setTestingConnection] = useState(false);
    const [showSpecPreview, setShowSpecPreview] = useState(false);
    const sendingRef = useRef(false);

    const [openwaConfig, setOpenwaConfig] = useState<OpenWaConfig>(() => ({
        ...DEFAULT_OPENWA_CONFIG,
        ...(initialSaved?.openwa || {}),
    }));

    const [config, setConfig] = useState(
        () =>
            initialSaved?.config || {
                minDelay: 3,
                maxDelay: 8,
                appendRandomId: true,
                batchSize: 10,
            },
    );
    const [logs, setLogs] = useState<string[]>([]);

    useEffect(() => {
        if (initialSaved?.imageBase64) {
            fetch(initialSaved.imageBase64)
                .then((res) => res.blob())
                .then((blob) => {
                    const file = new File([blob], 'restored_image.png', { type: 'image/png' });
                    setImage(file);
                })
                .catch((err) => console.error('Failed to restore image', err));
        }
    }, [initialSaved]);

    useEffect(() => {
        const timer = setTimeout(() => {
            void (async () => {
                let imageBase64: string | null = null;
                if (image) {
                    imageBase64 = await fileToDataUrl(image);
                }
                saveCampaignState({ message, config, openwa: openwaConfig, imageBase64 });
            })();
        }, 600);
        return () => clearTimeout(timer);
    }, [message, config, openwaConfig, image]);

    const addToLog = (msg: string) => {
        const time = new Date().toLocaleTimeString();
        setLogs((prev) => [`[${time}] ${msg}`, ...prev].slice(0, 60));
    };

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    const handleTestConnection = async () => {
        setTestingConnection(true);
        setNotice(null);
        try {
            const result = await checkOpenWaHealth(openwaConfig);
            setNotice({ status: 'success', message: result.statusText });
            addToLog(result.statusText);
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Unable to reach OpenWA server';
            setNotice({
                status: 'error',
                message: `OpenWA health check failed: ${msg}. Ensure your @open-wa/wa-automate server has CORS enabled.`,
            });
            addToLog(`OpenWA health check failed: ${msg}`);
        } finally {
            setTestingConnection(false);
        }
    };

    const startCampaign = async () => {
        if (sending || sendingRef.current) return;

        if (contacts.length === 0) {
            setNotice({ status: 'warning', message: 'No contacts found. Import contacts first.' });
            return;
        }

        if (!openwaConfig.baseUrl.trim()) {
            setNotice({ status: 'warning', message: 'Enter an OpenWA server URL first.' });
            return;
        }

        setNotice(null);
        setSending(true);
        sendingRef.current = true;
        setProgress({ current: 0, total: contacts.length, sent: 0, failed: 0 });
        addToLog(`Starting OpenWA (${openwaConfig.apiFlavor}) campaign to ${contacts.length} contacts...`);

        let imagePayload: { dataUrl: string; filename: string } | null = null;
        if (image) {
            imagePayload = {
                dataUrl: await fileToDataUrl(image),
                filename: image.name || 'attachment.png',
            };
        }

        let sentCount = 0;
        let failedCount = 0;

        for (let i = 0; i < contacts.length; i++) {
            if (!sendingRef.current) {
                addToLog('Campaign stopped by user.');
                break;
            }

            const contact = contacts[i];
            setProgress({ current: i + 1, total: contacts.length, sent: sentCount, failed: failedCount });

            try {
                const processedMsg = processMessage(message, contact, {
                    appendRandomId: config.appendRandomId,
                });

                const result = await sendOpenWaMessage(
                    openwaConfig,
                    contact.phone || '',
                    processedMsg,
                    imagePayload,
                );
                sentCount++;
                addToLog(`Sent to ${result.chatId} (HTTP ${result.status})`);
            } catch (error) {
                failedCount++;
                const errMsg = error instanceof Error ? error.message : String(error);
                addToLog(`Failed for ${contact.phone}: ${errMsg}`);
            }

            setProgress({ current: i + 1, total: contacts.length, sent: sentCount, failed: failedCount });

            if (sendingRef.current && i < contacts.length - 1) {
                const min = Math.max(0, config.minDelay);
                const max = Math.max(min, config.maxDelay);
                const delayMs = Math.floor(Math.random() * (max - min + 1) + min) * 1000;
                addToLog(`Waiting ${delayMs / 1000}s before next recipient...`);
                await sleep(delayMs);
            }
        }

        setSending(false);
        sendingRef.current = false;
        addToLog(`Campaign finished. Sent: ${sentCount}, Failed: ${failedCount}.`);
    };

    const stopCampaign = () => {
        setSending(false);
        sendingRef.current = false;
        addToLog('Stopping campaign...');
    };

    const sampleContact = contacts[0] || { name: 'Aarav', phone: '9876543210' };
    const samplePreview = buildOpenWaRequest(
        openwaConfig,
        sampleContact.phone || '9876543210',
        processMessage(message, sampleContact, { appendRandomId: config.appendRandomId }),
        image ? { dataUrl: 'data:image/png;base64,<base64>', filename: image.name } : null,
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <PageHeader
                title="OpenWA Campaign Dispatcher"
                description="Send personalized Spintax & media broadcasts over the OpenWA (@open-wa/wa-automate) HTTP REST API specification."
                badge={`${contacts.length} contacts ready`}
            />

            {notice ? (
                <Notice status={notice.status} onRemove={() => setNotice(null)}>
                    {notice.message}
                </Notice>
            ) : null}

            <Card>
                <CardHeader>
                    <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>OpenWA Server Specification</h2>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <Button
                            variant="tertiary"
                            size="compact"
                            onClick={() => setShowSpecPreview((v) => !v)}
                        >
                            {showSpecPreview ? 'Hide Request Preview' : 'Inspect JSON Spec'}
                        </Button>
                        <Button
                            variant="secondary"
                            size="compact"
                            onClick={() => void handleTestConnection()}
                            disabled={testingConnection}
                        >
                            <PlugZap size={14} /> {testingConnection ? 'Checking...' : 'Test OpenWA Server'}
                        </Button>
                    </div>
                </CardHeader>
                <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                    <div className="hr-form-grid">
                        <TextControl
                            label="OpenWA Server URL"
                            value={openwaConfig.baseUrl}
                            placeholder="http://localhost:8002"
                            onChange={(val) => setOpenwaConfig((p) => ({ ...p, baseUrl: val }))}
                            __next40pxDefaultSize
                            __nextHasNoMarginBottom
                        />
                        <SelectControl<string>
                            label="OpenWA API Specification"
                            value={openwaConfig.apiFlavor}
                            options={API_FLAVOR_OPTIONS}
                            onChange={(val) =>
                                setOpenwaConfig((p) => ({
                                    ...p,
                                    apiFlavor: val === 'session-v2' ? 'session-v2' : ('easy-api' as OpenWaApiFlavor),
                                }))
                            }
                            __nextHasNoMarginBottom
                        />
                        {openwaConfig.apiFlavor === 'session-v2' ? (
                            <TextControl
                                label="Session ID"
                                value={openwaConfig.sessionId}
                                placeholder="default"
                                onChange={(val) => setOpenwaConfig((p) => ({ ...p, sessionId: val }))}
                                __next40pxDefaultSize
                                __nextHasNoMarginBottom
                            />
                        ) : null}
                        <TextControl
                            label="API Key (X-API-Key Header)"
                            type="password"
                            value={openwaConfig.apiKey}
                            placeholder="Optional owa_k1_..."
                            onChange={(val) => setOpenwaConfig((p) => ({ ...p, apiKey: val }))}
                            __next40pxDefaultSize
                            __nextHasNoMarginBottom
                        />
                        <TextControl
                            label="Default Country Code"
                            value={openwaConfig.defaultCountryCode}
                            placeholder="91"
                            onChange={(val) =>
                                setOpenwaConfig((p) => ({ ...p, defaultCountryCode: val }))
                            }
                            __next40pxDefaultSize
                            __nextHasNoMarginBottom
                        />
                    </div>

                    {showSpecPreview && (
                        <pre
                            style={{
                                background: '#0f172a',
                                color: '#e2e8f0',
                                padding: '0.85rem 1rem',
                                borderRadius: '8px',
                                fontSize: '0.78rem',
                                overflowX: 'auto',
                                margin: 0,
                            }}
                        >
                            {`POST ${samplePreview.url}\nHeaders: ${JSON.stringify(samplePreview.headers)}\nBody: ${JSON.stringify(samplePreview.body, null, 2)}`}
                        </pre>
                    )}
                </CardBody>
            </Card>

            <div className="wa-two-col">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <Card>
                        <CardHeader>
                            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Message & Media</h2>
                        </CardHeader>
                        <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div className="wpds-dropzone" style={{ padding: '1rem' }}>
                                <input
                                    type="file"
                                    accept="image/png, image/jpeg"
                                    onChange={(e) => setImage(e.target.files?.[0] || null)}
                                    aria-label="Attach image"
                                />
                                <span style={{ fontSize: '0.88rem', fontWeight: 500 }}>
                                    {image ? `Selected: ${image.name}` : 'Optional: Attach PNG or JPEG image'}
                                </span>
                                {image ? (
                                    <Button
                                        variant="tertiary"
                                        isDestructive
                                        onClick={(e: React.MouseEvent) => {
                                            e.preventDefault();
                                            setImage(null);
                                        }}
                                        style={{ position: 'relative', zIndex: 2 }}
                                    >
                                        Remove Image
                                    </Button>
                                ) : null}
                            </div>

                            <TextareaControl
                                label="Message Body"
                                value={message}
                                onChange={setMessage}
                                rows={6}
                                placeholder="Type your message here... Use {name} or {Hello|Hi|Hey}."
                                __nextHasNoMarginBottom
                            />

                            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
                                <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--wpds-color-fg-muted)' }}>
                                    Insert:
                                </span>
                                {['name', 'phone'].map((v) => (
                                    <Button
                                        key={v}
                                        variant="secondary"
                                        onClick={() => setMessage((prev) => `${prev} {${v}}`)}
                                    >
                                        {`{${v}}`}
                                    </Button>
                                ))}
                                <Button
                                    variant="secondary"
                                    onClick={() => setMessage((prev) => `${prev} {Hello|Hi|Hey}`)}
                                >
                                    Spintax
                                </Button>
                            </div>
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader>
                            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Anti-Ban Protection</h2>
                        </CardHeader>
                        <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <CheckboxControl
                                label="Append unique random ID to each message"
                                checked={config.appendRandomId}
                                onChange={(checked) =>
                                    setConfig({ ...config, appendRandomId: checked })
                                }
                                __nextHasNoMarginBottom
                            />
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                                <TextControl
                                    label="Min Delay (sec)"
                                    type="number"
                                    value={String(config.minDelay)}
                                    onChange={(val) =>
                                        setConfig({ ...config, minDelay: Number(val) || 0 })
                                    }
                                    __next40pxDefaultSize
                                    __nextHasNoMarginBottom
                                />
                                <TextControl
                                    label="Max Delay (sec)"
                                    type="number"
                                    value={String(config.maxDelay)}
                                    onChange={(val) =>
                                        setConfig({ ...config, maxDelay: Number(val) || 0 })
                                    }
                                    __next40pxDefaultSize
                                    __nextHasNoMarginBottom
                                />
                            </div>
                        </CardBody>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <div>
                            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Campaign Execution</h2>
                            <span style={{ fontSize: '0.8rem', color: 'var(--wpds-color-fg-muted)' }}>
                                Processed {progress.current} / {progress.total || contacts.length} ({progress.sent} sent, {progress.failed} failed)
                            </span>
                        </div>
                        {!sending ? (
                            <Button variant="primary" onClick={() => void startCampaign()}>
                                <Play size={15} style={{ marginRight: '0.35rem' }} aria-hidden="true" />
                                Start OpenWA Broadcast
                            </Button>
                        ) : (
                            <Button variant="secondary" isDestructive onClick={stopCampaign}>
                                <Pause size={15} style={{ marginRight: '0.35rem' }} aria-hidden="true" />
                                Stop
                            </Button>
                        )}
                    </CardHeader>
                    <CardBody>
                        <div className="wa-log-box">
                            {logs.length === 0 ? (
                                <span>Ready to dispatch via OpenWA API...</span>
                            ) : (
                                logs.map((log, i) => (
                                    <div key={i} style={{ marginBottom: '0.3rem' }}>
                                        {log}
                                    </div>
                                ))
                            )}
                        </div>
                    </CardBody>
                </Card>
            </div>
        </div>
    );
}
