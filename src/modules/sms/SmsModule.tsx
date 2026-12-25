import React, { useEffect, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import axios from 'axios';
import {
    Button,
    Card,
    CardBody,
    CardHeader,
    Notice,
    SelectControl,
    TextControl,
    TextareaControl,
} from '@wordpress/components';
import { Play, RotateCcw, Send, Square, Trash2, Upload } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { StepIndicator } from '../../components/StepIndicator';
import { sqliteWorkspace } from '../../db/sqliteWorkspace';

interface SmsRecipientRow extends Record<string, unknown> {
    __status: string;
    __log: string;
}

const DEFAULT_API_URL = 'https://www.bestsmsdeals.in/api/mt/SendSMS';

const SMS_STEPS = [
    { number: 1, label: 'Gateway Setup' },
    { number: 2, label: 'Compose Template' },
    { number: 3, label: 'Upload & Send' },
];

export const SmsModule: React.FC = () => {
    const [apiConfig, setApiConfig] = useState({
        user: '',
        password: '',
        senderid: '',
        channel: 'Trans',
        DCS: '8',
        flashsms: '0',
        route: '',
        apiUrl: DEFAULT_API_URL,
    });
    const [data, setData] = useState<SmsRecipientRow[]>([]);
    const [headers, setHeaders] = useState<string[]>([]);
    const [phoneColumn, setPhoneColumn] = useState('');
    const [smsTemplate, setSmsTemplate] = useState(
        'પ્રિય {#name#}, આગામી રવિવારે પારિવારિક સંસ્કાર સિંચન સભાનો લાભ લેવા અમારું ભાવભર્યું આમંત્રણ છે.',
    );
    const [isSending, setIsSending] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);
    const stopSendingRef = useRef(false);
    const [delayMs, setDelayMs] = useState(1000);

    useEffect(() => {
        const loadFromSqlite = () => {
            if (!sqliteWorkspace.isReady()) return;
            const savedUrl = sqliteWorkspace.getSetting('sms_api_url');
            const savedUser = sqliteWorkspace.getSetting('sms_api_username');
            const savedSender = sqliteWorkspace.getSetting('sms_sender_id');
            const savedTemplate = sqliteWorkspace.getSetting('sms_template_text');
            if (savedUrl || savedUser || savedSender) {
                setApiConfig((prev) => ({
                    ...prev,
                    apiUrl: savedUrl || prev.apiUrl,
                    user: savedUser || prev.user,
                    senderid: savedSender || prev.senderid,
                }));
            }
            if (savedTemplate) {
                setSmsTemplate(savedTemplate);
            }
            const storedRows = sqliteWorkspace.getSmsRecipients<SmsRecipientRow>();
            if (storedRows.length > 0) {
                setData(storedRows);
                const firstKeys = Object.keys(storedRows[0]).filter((k) => !k.startsWith('__'));
                setHeaders(firstKeys);
                const guessedPhone =
                    firstKeys.find(
                        (k) =>
                            k.toLowerCase().includes('phone') ||
                            k.toLowerCase().includes('mobile') ||
                            k.toLowerCase().includes('number'),
                    ) || firstKeys[0];
                if (guessedPhone) setPhoneColumn(guessedPhone);
            }
        };

        loadFromSqlite();
        return sqliteWorkspace.subscribe(loadFromSqlite);
    }, []);

    const persistConfigSetting = (key: string, val: string) => {
        if (sqliteWorkspace.isReady()) {
            sqliteWorkspace.saveSetting(key, val);
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const binary = evt.target?.result;
                const wb = XLSX.read(binary, { type: 'array' });
                const ws = wb.Sheets[wb.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
                if (rows.length > 0) {
                    const colHeaders = Object.keys(rows[0]);
                    const formattedRows: SmsRecipientRow[] = rows.map((row) => ({
                        ...row,
                        __status: 'pending',
                        __log: '',
                    }));
                    setHeaders(colHeaders);
                    setData(formattedRows);
                    if (sqliteWorkspace.isReady()) {
                        sqliteWorkspace.saveSmsRecipients(formattedRows);
                    }
                    const guessed =
                        colHeaders.find(
                            (h) =>
                                h.toLowerCase().includes('phone') ||
                                h.toLowerCase().includes('mobile') ||
                                h.toLowerCase().includes('number'),
                        ) || colHeaders[0];
                    setPhoneColumn(guessed);
                    setNotice(`Loaded ${formattedRows.length} recipient rows into SQLite.`);
                }
            } catch (err) {
                setNotice(
                    `Failed to parse spreadsheet: ${err instanceof Error ? err.message : String(err)}`,
                );
            }
        };
        reader.readAsArrayBuffer(file);
        e.target.value = '';
    };

    const formatMessage = (template: string, row: Record<string, unknown>) => {
        let msg = template;
        headers.forEach((h) => {
            const regex = new RegExp(`\\{#${h}#\\}`, 'gi');
            msg = msg.replace(regex, String(row[h] ?? ''));
        });
        return msg;
    };

    const startSending = async () => {
        if (!apiConfig.user || !apiConfig.password || !apiConfig.senderid) {
            setNotice('Enter API Username, Password, and Sender ID before sending.');
            return;
        }
        if (!phoneColumn || data.length === 0) {
            setNotice('Upload recipients and select a phone number column first.');
            return;
        }

        setIsSending(true);
        stopSendingRef.current = false;

        const nextRows = [...data];
        for (let i = 0; i < nextRows.length; i++) {
            if (stopSendingRef.current) break;
            const row = nextRows[i];
            if (row.__status === 'sent') continue;

            const rawPhone = String(row[phoneColumn] ?? '').trim();
            if (!rawPhone) {
                nextRows[i] = { ...row, __status: 'error', __log: 'Empty phone number' };
                setData([...nextRows]);
                continue;
            }

            try {
                const response = await axios.get(apiConfig.apiUrl, {
                    params: {
                        user: apiConfig.user,
                        password: apiConfig.password,
                        senderid: apiConfig.senderid,
                        channel: apiConfig.channel,
                        DCS: apiConfig.DCS,
                        flashsms: apiConfig.flashsms,
                        number: rawPhone,
                        text: formatMessage(smsTemplate, row),
                        route: apiConfig.route,
                    },
                });
                const ok = response.status === 200;
                nextRows[i] = {
                    ...row,
                    __status: ok ? 'sent' : 'error',
                    __log: JSON.stringify(response.data).slice(0, 120),
                };
            } catch (err) {
                nextRows[i] = {
                    ...row,
                    __status: 'error',
                    __log: err instanceof Error ? err.message : 'Request failed',
                };
            }

            setData([...nextRows]);
            if (sqliteWorkspace.isReady()) {
                sqliteWorkspace.saveSmsRecipients(nextRows);
            }
            if (!stopSendingRef.current && i < nextRows.length - 1) {
                await new Promise((r) => setTimeout(r, delayMs));
            }
        }
        setIsSending(false);
    };

    const stats = {
        total: data.length,
        sent: data.filter((d) => d.__status === 'sent').length,
        error: data.filter((d) => d.__status === 'error').length,
        pending: data.filter((d) => d.__status === 'pending').length,
    };

    const activeStep = data.length > 0 ? 3 : apiConfig.user && apiConfig.senderid ? 2 : 1;

    return (
        <main className="app-main wide">
            <PageHeader
                title="SMS Campaign Dispatcher"
                description="Configure HTTP SMS gateway credentials, merge spreadsheet variables cleanly, and dispatch batches stored in SQLite."
                badge={data.length > 0 ? `${stats.sent}/${stats.total} Sent` : 'Ready'}
                actions={
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {isSending ? (
                            <Button
                                variant="secondary"
                                isDestructive
                                onClick={() => {
                                    stopSendingRef.current = true;
                                }}
                            >
                                <Square size={14} /> Stop Sending
                            </Button>
                        ) : (
                            <Button
                                variant="primary"
                                onClick={() => void startSending()}
                                disabled={data.length === 0}
                            >
                                <Play size={14} /> Start Dispatch
                            </Button>
                        )}
                    </div>
                }
            />

            <StepIndicator steps={SMS_STEPS} activeStep={activeStep} />

            {notice && (
                <div style={{ marginBottom: '1rem' }}>
                    <Notice status="info" onRemove={() => setNotice(null)}>
                        {notice}
                    </Notice>
                </div>
            )}

            <div className="sms-grid">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <Card>
                        <CardHeader>
                            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Gateway Configuration</h2>
                        </CardHeader>
                        <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <TextControl
                                label="API URL"
                                value={apiConfig.apiUrl}
                                onChange={(val) => {
                                    setApiConfig((p) => ({ ...p, apiUrl: val }));
                                    persistConfigSetting('sms_api_url', val);
                                }}
                                __nextHasNoMarginBottom
                            />
                            <div className="hr-form-grid">
                                <TextControl
                                    label="API Username"
                                    value={apiConfig.user}
                                    onChange={(val) => {
                                        setApiConfig((p) => ({ ...p, user: val }));
                                        persistConfigSetting('sms_api_username', val);
                                    }}
                                    __nextHasNoMarginBottom
                                />
                                <TextControl
                                    label="API Password"
                                    type="password"
                                    value={apiConfig.password}
                                    onChange={(val) => setApiConfig((p) => ({ ...p, password: val }))}
                                    __nextHasNoMarginBottom
                                />
                                <TextControl
                                    label="Sender ID"
                                    value={apiConfig.senderid}
                                    onChange={(val) => {
                                        setApiConfig((p) => ({ ...p, senderid: val }));
                                        persistConfigSetting('sms_sender_id', val);
                                    }}
                                    __nextHasNoMarginBottom
                                />
                                <TextControl
                                    label="Delay (ms)"
                                    type="number"
                                    value={String(delayMs)}
                                    onChange={(val) => setDelayMs(Number(val) || 500)}
                                    __nextHasNoMarginBottom
                                />
                            </div>
                        </CardBody>
                    </Card>

                    <Card>
                        <CardHeader>
                            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Message Template</h2>
                        </CardHeader>
                        <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            <TextareaControl
                                label="SMS Body"
                                rows={4}
                                value={smsTemplate}
                                onChange={(val) => {
                                    setSmsTemplate(val);
                                    persistConfigSetting('sms_template_text', val);
                                }}
                                help="Insert column placeholders using {#column_name#} syntax."
                                __nextHasNoMarginBottom
                            />
                            {headers.length > 0 && (
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                                    {headers.map((h) => (
                                        <Button
                                            key={h}
                                            variant="secondary"
                                            size="compact"
                                            onClick={() => setSmsTemplate((t) => `${t} {#${h}#}`)}
                                        >
                                            +{`{#${h}#}`}
                                        </Button>
                                    ))}
                                </div>
                            )}
                        </CardBody>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '0.5rem' }}>
                            <h2 style={{ fontSize: '1rem', fontWeight: 600 }}>Recipients ({stats.total})</h2>
                            {data.length > 0 && (
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <Button
                                        variant="secondary"
                                        size="compact"
                                        onClick={() => {
                                            const reset = data.map((d) => ({ ...d, __status: 'pending', __log: '' }));
                                            setData(reset);
                                            if (sqliteWorkspace.isReady()) sqliteWorkspace.saveSmsRecipients(reset);
                                        }}
                                    >
                                        <RotateCcw size={13} /> Reset Status
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        isDestructive
                                        size="compact"
                                        onClick={() => {
                                            setData([]);
                                            setHeaders([]);
                                            if (sqliteWorkspace.isReady()) sqliteWorkspace.clearSmsRecipients();
                                        }}
                                    >
                                        <Trash2 size={13} /> Clear
                                    </Button>
                                </div>
                            )}
                        </div>
                    </CardHeader>
                    <CardBody style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <label className="wpds-dropzone">
                            <Upload size={24} color="var(--wpds-color-bg-interactive-brand)" />
                            <strong>Upload Recipient Spreadsheet</strong>
                            <span style={{ fontSize: '0.82rem', color: 'var(--wpds-color-fg-muted)' }}>
                                Supports .xlsx, .xls, and .csv files
                            </span>
                            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} />
                        </label>

                        {headers.length > 0 && (
                            <SelectControl<string>
                                label="Phone Number Column"
                                value={phoneColumn}
                                options={headers.map((h) => ({ label: h, value: h }))}
                                onChange={setPhoneColumn}
                                __nextHasNoMarginBottom
                            />
                        )}

                        {data.length > 0 ? (
                            <div className="wpds-table-wrap">
                                <table className="wpds-table">
                                    <thead>
                                        <tr>
                                            <th>Phone ({phoneColumn})</th>
                                            <th>Preview Message</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {data.slice(0, 50).map((row, idx) => (
                                            <tr key={idx}>
                                                <td>{String(row[phoneColumn] ?? '')}</td>
                                                <td style={{ maxWidth: '280px', whiteSpace: 'normal' }}>
                                                    {formatMessage(smsTemplate, row)}
                                                </td>
                                                <td>
                                                    <span
                                                        className={`wpds-badge ${
                                                            row.__status === 'sent'
                                                                ? 'is-success'
                                                                : row.__status === 'error'
                                                                  ? 'is-error'
                                                                  : ''
                                                        }`}
                                                    >
                                                        <Send size={11} /> {row.__status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div style={{ fontSize: '0.85rem', color: 'var(--wpds-color-fg-muted)', textAlign: 'center', padding: '1rem 0' }}>
                                No recipients uploaded yet. Upload a CSV or Excel sheet to preview personalized SMS messages.
                            </div>
                        )}
                    </CardBody>
                </Card>
            </div>
        </main>
    );
};

export default SmsModule;
