import React, { useState } from 'react';
import {
    Button,
    Notice,
    SelectControl,
    Spinner,
    TextControl,
    TextareaControl,
} from '@wordpress/components';
import { DatabaseService } from './hrSqliteBridge';
import { Save } from 'lucide-react';

const DEFAULT_OFFER_TEMPLATE = `Date: {{Date}}

To,
{{Name}}

Subject: Offer of Employment - {{Role}}

Dear {{Name}},

We are pleased to offer you the position of **{{Role}}** at **{{CompanyName}}**. We were impressed with your qualifications and believe you will be a valuable asset to our team.

**Position Details:**
- Designation: **{{Role}}**
- Employment Type: **{{Type}}**
- Start Date: **{{StartDate}}**
- CTC (Annual): **{{Salary}}** ({{AmountInWords}})

You will be expected to carry out the duties and responsibilities as described in the job description.

We look forward to welcoming you to **{{CompanyName}}**.

Sincerely,

Authorized Signatory
{{CompanyName}}`;

const readInitialHrSettings = () => {
    try {
        return {
            companyName: DatabaseService.getSetting('companyName') || '',
            companyAddress: DatabaseService.getSetting('companyAddress') || '',
            logoBase64: DatabaseService.getSetting('logoBase64') || '',
            emailService: DatabaseService.getSetting('emailService') || 'mailto',
            gmailToken: DatabaseService.getSetting('gmailToken') || '',
            offerTemplate: DatabaseService.getSetting('offerTemplate') || DEFAULT_OFFER_TEMPLATE,
        };
    } catch {
        return {
            companyName: '',
            companyAddress: '',
            logoBase64: '',
            emailService: 'mailto',
            gmailToken: '',
            offerTemplate: DEFAULT_OFFER_TEMPLATE,
        };
    }
};

export default function Settings() {
    const [settings, setSettings] = useState(() => readInitialHrSettings());
    const [loading] = useState(false);
    const [error] = useState(null);
    const [statusNotice, setStatusNotice] = useState(null);

    const setField = (key) => (value) => {
        setSettings((prev) => ({ ...prev, [key]: value }));
    };

    const handleLogoUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setSettings((prev) => ({ ...prev, logoBase64: reader.result }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = () => {
        try {
            DatabaseService.saveSetting('companyName', settings.companyName);
            DatabaseService.saveSetting('companyAddress', settings.companyAddress);
            DatabaseService.saveSetting('logoBase64', settings.logoBase64);
            DatabaseService.saveSetting('emailService', settings.emailService);
            DatabaseService.saveSetting('gmailToken', settings.gmailToken);
            DatabaseService.saveSetting('offerTemplate', settings.offerTemplate);

            DatabaseService.saveDatabase()
                .then(() => {
                    setStatusNotice({ status: 'success', message: 'Settings saved successfully.' });
                })
                .catch((err) => {
                    setStatusNotice({
                        status: 'warning',
                        message: `Settings saved in memory, but database file update failed: ${err.message}`,
                    });
                });
        } catch (err) {
            setStatusNotice({ status: 'error', message: `Failed to save settings: ${err.message}` });
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '2rem' }}>
                <Spinner />
                <span>Loading settings...</span>
            </div>
        );
    }

    if (error) {
        return (
            <Notice status="error" isDismissible={false}>
                <strong>Error Loading Settings:</strong> {error}{' '}
                <Button variant="secondary" onClick={() => setSettings(readInitialHrSettings())}>
                    Retry
                </Button>
            </Notice>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {statusNotice ? (
                <Notice status={statusNotice.status} onRemove={() => setStatusNotice(null)}>
                    {statusNotice.message}
                </Notice>
            ) : null}

            <div className="hr-grid-2">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>Company Details</h2>
                    <TextControl
                        label="Company Name"
                        placeholder="Ex: Acme Corp"
                        value={settings.companyName}
                        onChange={setField('companyName')}
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    <TextareaControl
                        label="Address"
                        placeholder="123 Business Rd, Tech City..."
                        rows={3}
                        value={settings.companyAddress}
                        onChange={setField('companyAddress')}
                        __nextHasNoMarginBottom
                    />
                    <div>
                        <label
                            style={{
                                display: 'block',
                                fontSize: '11px',
                                fontWeight: 500,
                                textTransform: 'uppercase',
                                marginBottom: '0.4rem',
                            }}
                        >
                            Company Logo
                        </label>
                        <input type="file" accept="image/*" onChange={handleLogoUpload} />
                        {settings.logoBase64 ? (
                            <div
                                style={{
                                    marginTop: '0.6rem',
                                    padding: '0.5rem',
                                    border: '1px solid var(--wpds-color-border-subtle)',
                                    borderRadius: 'var(--radius-control)',
                                    width: 'fit-content',
                                }}
                            >
                                <img
                                    src={settings.logoBase64}
                                    alt="Company Logo"
                                    style={{ height: '64px', objectFit: 'contain' }}
                                />
                            </div>
                        ) : null}
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 600 }}>Email Configuration</h2>
                    <SelectControl
                        label="Email Service"
                        value={settings.emailService}
                        onChange={setField('emailService')}
                        options={[
                            { label: 'Desktop Email Client (mailto:)', value: 'mailto' },
                            { label: 'Gmail API (Advanced)', value: 'gmail_api' },
                        ]}
                        help="'mailto' opens your default email app. 'Gmail API' requires a valid access token."
                        __next40pxDefaultSize
                        __nextHasNoMarginBottom
                    />
                    {settings.emailService === 'gmail_api' ? (
                        <TextControl
                            label="Gmail Access Token"
                            type="password"
                            placeholder="OAuth2 Access Token"
                            value={settings.gmailToken}
                            onChange={setField('gmailToken')}
                            __next40pxDefaultSize
                            __nextHasNoMarginBottom
                        />
                    ) : null}
                </div>
            </div>

            <div style={{ borderTop: '1px solid var(--wpds-color-border-subtle)', paddingTop: '1.25rem' }}>
                <TextareaControl
                    label="Offer Letter Template"
                    help="Use **text** for bold, - for bullets, and placeholders like {{Name}}, {{Role}}, {{CompanyName}}, {{Salary}}."
                    rows={12}
                    value={settings.offerTemplate}
                    onChange={setField('offerTemplate')}
                    __nextHasNoMarginBottom
                />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button variant="primary" onClick={handleSave}>
                    <Save size={16} style={{ marginRight: '0.4rem' }} aria-hidden="true" />
                    Save Configuration
                </Button>
            </div>
        </div>
    );
}
