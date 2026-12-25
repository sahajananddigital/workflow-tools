import React, { useState } from 'react';
import {
    Button,
    ButtonGroup,
    Card,
    CardBody,
    CardDivider,
    CardFooter,
    CardHeader,
    ExternalLink,
    Notice,
    TextControl,
} from '@wordpress/components';
import { Check, Layers, Play, ShieldCheck, Trash2 } from 'lucide-react';
import { FOSSBILLING_ORDER_URL } from '../../config/billing';
import { DEFAULT_PLATFORM, PLATFORMS, getPlatformDefinition, normalizeStoreUrl } from '../../services/platforms/registry';
import type { PlatformId } from '../../types/platform';
import { maskApiKey } from '../../utils/formatting';
import { getDocsUrl, getHomeUrl } from '../../utils/paths';
import { useBilling } from '../billing/BillingContext';
import { useAuth } from './AuthContext';
import './Auth.css';

type SetupStep = 1 | 2 | 3;

export const LoginForm: React.FC = () => {
    const { login, enterPlayground, savedStores, switchStore, removeSavedStore } = useAuth();
    const { isLicensed, isTrial, hasAccess, isVerifying, license, verifyAndActivate, enableTrialMode, clearLicense } =
        useBilling();

    const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(DEFAULT_PLATFORM);
    const [step, setStep] = useState<SetupStep>(1);
    const [credentials, setCredentials] = useState({
        storeUrl: '',
        consumerKey: '',
        consumerSecret: '',
    });
    const [licenseKeyInput, setLicenseKeyInput] = useState(license.licenseKey || '');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const platformDef = getPlatformDefinition(selectedPlatform);
    const isPlatformActive = platformDef.status === 'active';
    const apiKeyCreationUrl = platformDef.getApiKeyCreationUrl?.(credentials.storeUrl) ?? null;

    const connectStore = async () => {
        setError('');
        setIsSubmitting(true);
        try {
            const success = await login({
                platform: selectedPlatform,
                ...credentials,
            });
            if (!success) {
                setError(`Connection failed. Please verify your ${platformDef.name} store URL and API keys.`);
                setStep(2);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
            setStep(2);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleStep1Submit = (e: React.FormEvent) => {
        e.preventDefault();
        const normalized = normalizeStoreUrl(credentials.storeUrl);
        if (!normalized) {
            setError('Please enter a valid Store URL (for example, https://your-store.com).');
            return;
        }
        setError('');
        setCredentials((prev) => ({ ...prev, storeUrl: normalized }));
        setStep(2);
    };

    const handleStep2Submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!credentials.consumerKey.trim() || !credentials.consumerSecret.trim()) {
            setError('Please enter both Consumer Key and Consumer Secret.');
            return;
        }
        setError('');
        if (hasAccess) {
            await connectStore();
        } else {
            setStep(3);
        }
    };

    const handleActivateAndConnect = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const result = await verifyAndActivate(licenseKeyInput);
        if (!result.valid) {
            setError(result.message);
            return;
        }
        await connectStore();
    };

    const handleTrialAndConnect = async () => {
        setError('');
        enableTrialMode();
        await connectStore();
    };

    const handleLaunchPlayground = async () => {
        setError('');
        if (!hasAccess) {
            enableTrialMode();
        }
        await enterPlayground();
    };

    const handleConnectSavedStore = async (storeId: string) => {
        const target = savedStores.find((s) => s.id === storeId);
        if (!target) return;

        setError('');
        setSelectedPlatform(target.platform);
        setCredentials({
            storeUrl: target.storeUrl,
            consumerKey: target.consumerKey,
            consumerSecret: target.consumerSecret,
        });

        if (!hasAccess) {
            setStep(3);
            return;
        }

        setIsSubmitting(true);
        try {
            const ok = await switchStore(storeId);
            if (!ok) {
                setError(`Connection failed for ${target.storeUrl}. Verify your API key is still active.`);
                setStep(2);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const steps: { num: SetupStep; label: string }[] = hasAccess
        ? [
              { num: 1, label: 'Store URL' },
              { num: 2, label: 'API Credentials' },
          ]
        : [
              { num: 1, label: 'Store URL' },
              { num: 2, label: 'API Credentials' },
              { num: 3, label: 'License & Connect' },
          ];

    return (
        <div className="app-shell">
            <header className="app-header">
                <div className="app-header-inner">
                    <div className="app-brand">
                        <Layers size={22} />
                        <span>Bulk Product Updater</span>
                    </div>
                    <nav className="app-nav">
                        <a href={getHomeUrl()} className="app-nav-link">
                            All Tools
                        </a>
                        <ExternalLink href={getDocsUrl()}>Docs</ExternalLink>
                        <ExternalLink href={FOSSBILLING_ORDER_URL}>Billing</ExternalLink>
                        <span className={`header-status-pill ${isLicensed ? 'pill-active' : isTrial ? 'pill-trial' : 'pill-neutral'}`}>
                            {isLicensed ? 'Licensed' : isTrial ? 'Trial Mode' : 'Setup'}
                        </span>
                    </nav>
                </div>
            </header>

            <main className="app-main onboarding-main">
                <div className="onboarding-intro">
                    <h1 className="hero-title">Connect your store</h1>
                    <p className="hero-subtitle">
                        One workspace to bulk update products across platforms — starting with WooCommerce.
                    </p>
                </div>

                <Card className="onboarding-card">
                    <CardHeader className="onboarding-card-header">
                        <div className="platform-switcher-wrap">
                            <span className="platform-switcher-label">Platform</span>
                            <ButtonGroup className="platform-button-group">
                                {PLATFORMS.map((platform) => {
                                    const isSelected = platform.id === selectedPlatform;
                                    return (
                                        <Button
                                            key={platform.id}
                                            variant={isSelected ? 'primary' : 'secondary'}
                                            size="compact"
                                            onClick={() => {
                                                setSelectedPlatform(platform.id);
                                                setStep(1);
                                                setError('');
                                            }}
                                        >
                                            {platform.name}
                                            {platform.status !== 'active' ? ' (Soon)' : ''}
                                        </Button>
                                    );
                                })}
                            </ButtonGroup>
                        </div>
                    </CardHeader>

                    <CardBody>
                        {!isPlatformActive ? (
                            <div className="wp-form-stack">
                                <Notice status="info" isDismissible={false}>
                                    <strong>{platformDef.name} integration is coming soon.</strong> {platformDef.tagline}
                                </Notice>
                                <div>
                                    <Button variant="primary" onClick={() => setSelectedPlatform('woocommerce')}>
                                        Use WooCommerce Now
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Google-style Linear Stepper */}
                                <ol className="stepper-bar" aria-label="Connection steps">
                                    {steps.map((item) => {
                                        const isDone = step > item.num;
                                        const isCurrent = step === item.num;
                                        return (
                                            <li
                                                key={item.num}
                                                className={`stepper-item ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                                            >
                                                <span className="stepper-dot">
                                                    {isDone ? <Check size={12} /> : item.num}
                                                </span>
                                                <span className="stepper-label">{item.label}</span>
                                            </li>
                                        );
                                    })}
                                </ol>

                                {error && (
                                    <div style={{ marginBottom: '1rem' }}>
                                        <Notice status="error" isDismissible={false}>
                                            {error}
                                        </Notice>
                                    </div>
                                )}

                                {step === 1 && (
                                    <form onSubmit={handleStep1Submit} className="wp-form-stack">
                                        {savedStores.length > 0 && (
                                            <div className="saved-stores-box">
                                                <div className="saved-stores-title">Saved Stores &amp; API Keys</div>
                                                <div className="saved-stores-list">
                                                    {savedStores.map((store) => (
                                                        <div key={store.id} className="saved-store-row">
                                                            <div className="saved-store-meta">
                                                                <div className="saved-store-url">
                                                                    {store.label ? `${store.label} — ` : ''}
                                                                    {store.storeUrl}
                                                                </div>
                                                                <div className="saved-store-key">
                                                                    {getPlatformDefinition(store.platform).name} · {maskApiKey(store.consumerKey)}
                                                                </div>
                                                            </div>
                                                            <div className="saved-store-actions">
                                                                <Button
                                                                    variant="secondary"
                                                                    size="compact"
                                                                    disabled={isSubmitting}
                                                                    onClick={() => handleConnectSavedStore(store.id)}
                                                                >
                                                                    Use Key
                                                                </Button>
                                                                <Button
                                                                    variant="tertiary"
                                                                    size="compact"
                                                                    isDestructive
                                                                    icon={<Trash2 size={14} />}
                                                                    label={`Remove ${store.storeUrl}`}
                                                                    onClick={() => removeSavedStore(store.id)}
                                                                />
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        <TextControl
                                            label={`${platformDef.name} Store URL`}
                                            placeholder="https://your-store.com"
                                            value={credentials.storeUrl}
                                            onChange={(val) =>
                                                setCredentials((prev) => ({ ...prev, storeUrl: val }))
                                            }
                                            help="Enter your store address first. On the next step we'll give you a direct link to create REST API keys if needed."
                                            __next40pxDefaultSize
                                            __nextHasNoMarginBottom
                                        />
                                        <div className="step-actions between">
                                            <Button
                                                variant="tertiary"
                                                onClick={handleLaunchPlayground}
                                                disabled={isSubmitting}
                                            >
                                                <Play size={14} /> Try Live Playground
                                            </Button>
                                            <Button type="submit" variant="primary">
                                                Continue
                                            </Button>
                                        </div>
                                    </form>
                                )}

                                {step === 2 && (
                                    <form onSubmit={handleStep2Submit} className="wp-form-stack">
                                        <div className="store-url-summary">
                                            <div>
                                                <span className="store-url-summary-label">Store URL</span>
                                                <div className="store-url-summary-value">{credentials.storeUrl}</div>
                                            </div>
                                            <Button
                                                variant="tertiary"
                                                onClick={() => {
                                                    setStep(1);
                                                    setError('');
                                                }}
                                            >
                                                Change
                                            </Button>
                                        </div>

                                        {apiKeyCreationUrl && (
                                            <Notice status="info" isDismissible={false}>
                                                <div className="api-key-notice">
                                                    <strong>Don&apos;t have API credentials yet?</strong>
                                                    <p>
                                                        Generate a <strong>Read/Write</strong> REST API key in your store admin, then paste your keys below.
                                                    </p>
                                                    <ExternalLink href={apiKeyCreationUrl}>
                                                        {platformDef.apiKeyHelpLabel || 'Create REST API Key'}
                                                    </ExternalLink>
                                                </div>
                                            </Notice>
                                        )}

                                        <TextControl
                                            label="Consumer Key"
                                            placeholder="ck_xxxxxxxxxxxxxxxxxxxxxxxx"
                                            value={credentials.consumerKey}
                                            onChange={(val) =>
                                                setCredentials((prev) => ({ ...prev, consumerKey: val }))
                                            }
                                            __next40pxDefaultSize
                                            __nextHasNoMarginBottom
                                        />

                                        <TextControl
                                            label="Consumer Secret"
                                            type="password"
                                            placeholder="cs_xxxxxxxxxxxxxxxxxxxxxxxx"
                                            value={credentials.consumerSecret}
                                            onChange={(val) =>
                                                setCredentials((prev) => ({ ...prev, consumerSecret: val }))
                                            }
                                            __next40pxDefaultSize
                                            __nextHasNoMarginBottom
                                        />

                                        <div className="step-actions between">
                                            <Button
                                                variant="secondary"
                                                onClick={() => {
                                                    setStep(1);
                                                    setError('');
                                                }}
                                            >
                                                Back
                                            </Button>
                                            <Button
                                                type="submit"
                                                variant="primary"
                                                isBusy={isSubmitting}
                                                disabled={
                                                    isSubmitting ||
                                                    !credentials.consumerKey.trim() ||
                                                    !credentials.consumerSecret.trim()
                                                }
                                            >
                                                {hasAccess ? `Connect ${platformDef.name}` : 'Continue'}
                                            </Button>
                                        </div>
                                    </form>
                                )}

                                {step === 3 && (
                                    <form onSubmit={handleActivateAndConnect} className="wp-form-stack">
                                        <Notice status="info" isDismissible={false}>
                                            <div className="api-key-notice">
                                                <strong>Subscription &amp; Licensing via FOSSBilling</strong>
                                                <p>
                                                    Enter your license key below, or start a free trial to explore the bulk editor right away.
                                                </p>
                                                <ExternalLink href={FOSSBILLING_ORDER_URL}>
                                                    Purchase or Manage License
                                                </ExternalLink>
                                            </div>
                                        </Notice>

                                        <TextControl
                                            label="FOSSBilling License Key"
                                            placeholder="Enter your license key"
                                            value={licenseKeyInput}
                                            onChange={setLicenseKeyInput}
                                            __next40pxDefaultSize
                                            __nextHasNoMarginBottom
                                        />

                                        <div className="step-actions between">
                                            <Button
                                                variant="secondary"
                                                onClick={() => {
                                                    setStep(2);
                                                    setError('');
                                                }}
                                            >
                                                Back
                                            </Button>
                                            <div className="step-actions-right">
                                                <Button
                                                    variant="secondary"
                                                    onClick={handleTrialAndConnect}
                                                    disabled={isSubmitting || isVerifying}
                                                >
                                                    Try Free Trial
                                                </Button>
                                                <Button
                                                    type="submit"
                                                    variant="primary"
                                                    isBusy={isVerifying || isSubmitting}
                                                    disabled={isVerifying || isSubmitting || !licenseKeyInput.trim()}
                                                >
                                                    Activate &amp; Connect
                                                </Button>
                                            </div>
                                        </div>
                                    </form>
                                )}
                            </>
                        )}
                    </CardBody>

                    <CardDivider />

                    <CardFooter className="onboarding-card-footer">
                        <div className="security-inline">
                            <ShieldCheck size={15} />
                            <span>Keys stay in your browser. Never sent to third-party servers.</span>
                        </div>
                        {hasAccess && (
                            <Button
                                variant="tertiary"
                                size="compact"
                                onClick={() => {
                                    clearLicense();
                                    setError('');
                                }}
                            >
                                {isLicensed ? 'Switch License' : 'Enter License Key'}
                            </Button>
                        )}
                    </CardFooter>
                </Card>
            </main>

            <footer className="app-footer">
                <div className="app-footer-inner">
                    <div>
                        <strong>Bulk Product Updater</strong> — Powered by{' '}
                        <ExternalLink href="https://sahajananddigital.in">Sahajanand Digital</ExternalLink>
                    </div>
                    <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
                        <ExternalLink href={getDocsUrl()}>Documentation</ExternalLink>
                        <ExternalLink href={FOSSBILLING_ORDER_URL}>Order License</ExternalLink>
                    </div>
                </div>
            </footer>
        </div>
    );
};
