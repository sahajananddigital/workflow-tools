import React, { useState } from 'react';
import { Button, ExternalLink, Notice, TextControl } from '@wordpress/components';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { getPlatformDefinition, normalizeStoreUrl } from '../../services/platforms/registry';
import { maskApiKey } from '../../utils/formatting';
import { useAuth } from './AuthContext';

interface StoreSwitcherModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSwitched?: () => void;
}

export const StoreSwitcherModal: React.FC<StoreSwitcherModalProps> = ({ isOpen, onClose, onSwitched }) => {
    const { savedStores, activeStoreId, switchStore, removeSavedStore, login } = useAuth();

    const [showAddForm, setShowAddForm] = useState(savedStores.length === 0);
    const [label, setLabel] = useState('');
    const [storeUrl, setStoreUrl] = useState('');
    const [consumerKey, setConsumerKey] = useState('');
    const [consumerSecret, setConsumerSecret] = useState('');
    const [error, setError] = useState('');
    const [isBusy, setIsBusy] = useState(false);

    const wooDef = getPlatformDefinition('woocommerce');
    const apiKeyCreationUrl = wooDef.getApiKeyCreationUrl?.(storeUrl) ?? null;

    const handleSwitch = async (storeId: string) => {
        setError('');
        setIsBusy(true);
        try {
            const ok = await switchStore(storeId);
            if (!ok) {
                setError('Could not connect using the saved store key. Check that the store is online and the key is still active.');
                return;
            }
            onSwitched?.();
            onClose();
        } finally {
            setIsBusy(false);
        }
    };

    const handleAddAndConnect = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const normalized = normalizeStoreUrl(storeUrl);
        if (!normalized) {
            setError('Please enter a valid Store URL (for example, https://your-store.com).');
            return;
        }
        if (!consumerKey.trim() || !consumerSecret.trim()) {
            setError('Please enter both Consumer Key and Consumer Secret.');
            return;
        }

        setIsBusy(true);
        try {
            const ok = await login({
                platform: 'woocommerce',
                label: label.trim() || undefined,
                storeUrl: normalized,
                consumerKey,
                consumerSecret,
            });
            if (!ok) {
                setError('Connection failed. Please verify the store URL and WooCommerce API credentials.');
                return;
            }
            setLabel('');
            setStoreUrl('');
            setConsumerKey('');
            setConsumerSecret('');
            setShowAddForm(false);
            onSwitched?.();
            onClose();
        } finally {
            setIsBusy(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Switch Store / API Keys" size="large">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {error && (
                    <Notice status="error" isDismissible={false}>
                        {error}
                    </Notice>
                )}

                {savedStores.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                        {savedStores.map((store) => {
                            const isActive = store.id === activeStoreId;
                            return (
                                <div
                                    key={store.id}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '0.75rem',
                                        padding: '0.75rem 0.9rem',
                                        border: isActive
                                            ? '1px solid var(--wpds-color-bg-interactive-brand)'
                                            : '1px solid var(--wpds-color-border-subtle)',
                                        borderRadius: '10px',
                                        background: isActive ? '#eff6ff' : '#ffffff',
                                    }}
                                >
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontWeight: 600, fontSize: '0.92rem', wordBreak: 'break-all' }}>
                                            {store.label ? `${store.label} — ` : ''}
                                            {store.storeUrl}
                                        </div>
                                        <div style={{ fontSize: '0.78rem', color: 'var(--wpds-color-fg-muted)' }}>
                                            {getPlatformDefinition(store.platform).name} · Key: {maskApiKey(store.consumerKey)}
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                                        {isActive ? (
                                            <span className="platform-badge badge-active">Active</span>
                                        ) : (
                                            <Button
                                                variant="primary"
                                                size="compact"
                                                disabled={isBusy}
                                                onClick={() => handleSwitch(store.id)}
                                            >
                                                Switch
                                            </Button>
                                        )}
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
                            );
                        })}
                    </div>
                )}

                {!showAddForm ? (
                    <div>
                        <Button variant="secondary" onClick={() => setShowAddForm(true)}>
                            <Plus size={15} /> Add Store / API Key
                        </Button>
                    </div>
                ) : (
                    <form
                        onSubmit={handleAddAndConnect}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.85rem',
                            padding: '1rem',
                            border: '1px solid var(--wpds-color-border-subtle)',
                            borderRadius: '10px',
                            background: 'var(--wpds-color-bg-surface-subtle)',
                        }}
                    >
                        <strong style={{ fontSize: '0.92rem' }}>Add Another Store or API Key</strong>

                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <div style={{ flex: 2, minWidth: '220px' }}>
                                <TextControl
                                    label="Store URL"
                                    placeholder="https://another-store.com"
                                    value={storeUrl}
                                    onChange={setStoreUrl}
                                    __next40pxDefaultSize
                                    __nextHasNoMarginBottom
                                />
                            </div>
                            <div style={{ flex: 1, minWidth: '150px' }}>
                                <TextControl
                                    label="Label (optional)"
                                    placeholder="e.g. Staging / Prod"
                                    value={label}
                                    onChange={setLabel}
                                    __next40pxDefaultSize
                                    __nextHasNoMarginBottom
                                />
                            </div>
                        </div>

                        {apiKeyCreationUrl && (
                            <Notice status="info" isDismissible={false}>
                                Need keys for this store?{' '}
                                <ExternalLink href={apiKeyCreationUrl}>Create WooCommerce REST API Key</ExternalLink>
                            </Notice>
                        )}

                        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                            <div style={{ flex: 1, minWidth: '200px' }}>
                                <TextControl
                                    label="Consumer Key"
                                    placeholder="ck_xxxxxxxxxxxxxxxxxxxxxxxx"
                                    value={consumerKey}
                                    onChange={setConsumerKey}
                                    __next40pxDefaultSize
                                    __nextHasNoMarginBottom
                                />
                            </div>
                            <div style={{ flex: 1, minWidth: '200px' }}>
                                <TextControl
                                    label="Consumer Secret"
                                    type="password"
                                    placeholder="cs_xxxxxxxxxxxxxxxxxxxxxxxx"
                                    value={consumerSecret}
                                    onChange={setConsumerSecret}
                                    __next40pxDefaultSize
                                    __nextHasNoMarginBottom
                                />
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                            {savedStores.length > 0 && (
                                <Button variant="secondary" onClick={() => setShowAddForm(false)}>
                                    Cancel
                                </Button>
                            )}
                            <Button
                                type="submit"
                                variant="primary"
                                isBusy={isBusy}
                                disabled={isBusy || !storeUrl.trim() || !consumerKey.trim() || !consumerSecret.trim()}
                            >
                                Save &amp; Switch
                            </Button>
                        </div>
                    </form>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <Button variant="secondary" onClick={onClose}>
                        Close
                    </Button>
                </div>
            </div>
        </Modal>
    );
};
