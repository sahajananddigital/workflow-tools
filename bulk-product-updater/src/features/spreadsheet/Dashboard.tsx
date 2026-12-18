import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, CardBody, ExternalLink, SearchControl, SelectControl } from '@wordpress/components';
import { ArrowLeftRight, CreditCard, Layers, LogOut, Plus, RotateCcw } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { FOSSBILLING_ORDER_URL } from '../../config/billing';
import { useProducts } from '../../hooks/useProducts';
import { resetPlaygroundStore } from '../../services/platforms/playground';
import { PLATFORMS, getPlatformDefinition } from '../../services/platforms/registry';
import { getDocsUrl } from '../../utils/paths';
import { useAuth } from '../auth/AuthContext';
import { StoreSwitcherModal } from '../auth/StoreSwitcherModal';
import { useBilling } from '../billing/BillingContext';
import { BillingModal } from '../billing/BillingModal';
import { AddProductModal } from '../products/components/AddProductModal';
import { ProductTable } from './components/ProductTable';
import './Spreadsheet.css';

const ROWS_PER_PAGE_OPTIONS = [
    { label: '10 / page', value: '10' },
    { label: '20 / page', value: '20' },
    { label: '50 / page', value: '50' },
    { label: '100 / page', value: '100' },
];

export const Dashboard: React.FC = () => {
    const { logout, storeUrl, platform, savedStores } = useAuth();
    const { isLicensed, isTrial } = useBilling();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(20);
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [isAddProductOpen, setIsAddProductOpen] = useState(false);
    const [isBillingOpen, setIsBillingOpen] = useState(false);
    const [isPlatformsOpen, setIsPlatformsOpen] = useState(false);
    const [isStoreSwitcherOpen, setIsStoreSwitcherOpen] = useState(false);
    const searchTimerRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
        };
    }, []);

    const handleSearchChange = (nextValue: string) => {
        setSearchInput(nextValue);
        if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);

        const trimmed = nextValue.trim();
        if (!trimmed) {
            setDebouncedSearch('');
            setPage(1);
            return;
        }

        searchTimerRef.current = window.setTimeout(() => {
            setDebouncedSearch(trimmed);
            setPage(1);
        }, 200);
    };

    const { data, isLoading } = useProducts({ page, per_page: perPage, search: debouncedSearch });

    const platformDef = getPlatformDefinition(platform);
    const isPlayground = platform === 'playground';

    const handleResetPlayground = () => {
        resetPlaygroundStore();
        setSearchInput('');
        setDebouncedSearch('');
        setPage(1);
        queryClient.invalidateQueries({ queryKey: ['products'] });
        queryClient.invalidateQueries({ queryKey: ['media'] });
    };

    const handleStoreSwitched = () => {
        setSearchInput('');
        setDebouncedSearch('');
        setPage(1);
    };

    return (
        <div className="app-shell">
            <header className="app-header">
                <div className="app-header-inner wide">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        <div className="app-brand">
                            <Layers size={22} />
                            <span>Bulk Product Updater</span>
                        </div>
                        <Button
                            variant="secondary"
                            size="compact"
                            onClick={() => setIsPlatformsOpen(true)}
                            title="View supported platforms"
                        >
                            {platformDef.name}
                        </Button>
                        <Button
                            variant="tertiary"
                            size="compact"
                            onClick={() => setIsStoreSwitcherOpen(true)}
                            title="Switch store or API keys"
                        >
                            <ArrowLeftRight size={13} />
                            <span className="store-url-chip">{storeUrl}</span>
                            {savedStores.length > 1 ? ` (${savedStores.length})` : ''}
                        </Button>
                    </div>

                    <div className="dashboard-header-actions">
                        <Button variant="primary" size="compact" onClick={() => setIsAddProductOpen(true)}>
                            <Plus size={15} /> Add Product
                        </Button>
                        {isPlayground && (
                            <Button variant="secondary" size="compact" onClick={handleResetPlayground}>
                                <RotateCcw size={14} /> Reset Demo
                            </Button>
                        )}
                        <Button variant="secondary" size="compact" onClick={() => setIsBillingOpen(true)}>
                            <CreditCard size={14} /> {isLicensed ? 'Licensed' : isTrial ? 'Trial Plan' : 'License'}
                        </Button>
                        <ExternalLink href={getDocsUrl()}>Docs</ExternalLink>
                        <Button variant="secondary" size="compact" isDestructive onClick={logout}>
                            <LogOut size={14} /> Logout
                        </Button>
                    </div>
                </div>
            </header>

            <main className="app-main wide">
                <Card className="spreadsheet-card">
                    <CardBody style={{ padding: 0 }}>
                        <div className="spreadsheet-topbar">
                            <div className="spreadsheet-topbar-left">
                                <div className="spreadsheet-search-wrap">
                                    <SearchControl
                                        label="Search products"
                                        placeholder="Search by name or SKU..."
                                        value={searchInput}
                                        onChange={handleSearchChange}
                                        size="compact"
                                        __nextHasNoMarginBottom
                                    />
                                </div>
                                <div style={{ fontSize: '0.875rem', color: 'var(--wpds-color-fg-secondary)' }}>
                                    Showing page <strong>{page}</strong> of <strong>{data?.totalPages || 1}</strong>
                                    {typeof data?.total === 'number' ? ` (${data.total} products)` : ''}
                                </div>
                            </div>

                            <div className="spreadsheet-topbar-right">
                                <div style={{ minWidth: '115px' }}>
                                    <SelectControl<string>
                                        aria-label="Rows per page"
                                        value={String(perPage)}
                                        options={ROWS_PER_PAGE_OPTIONS}
                                        onChange={(val) => {
                                            setPerPage(Number(val));
                                            setPage(1);
                                        }}
                                        size="compact"
                                        __nextHasNoMarginBottom
                                    />
                                </div>
                                <Button
                                    variant="secondary"
                                    size="compact"
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                >
                                    Prev
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="compact"
                                    onClick={() => setPage((p) => (data?.totalPages && p < data.totalPages ? p + 1 : p))}
                                    disabled={!data?.totalPages || page >= data.totalPages}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>

                        <ProductTable data={data?.products || []} isLoading={isLoading} />
                    </CardBody>
                </Card>
            </main>

            <footer className="app-footer">
                <div className="app-footer-inner" style={{ maxWidth: '1440px' }}>
                    <div>
                        <strong>Bulk Product Updater</strong> — Powered by{' '}
                        <ExternalLink href="https://sahajananddigital.in">Sahajanand Digital</ExternalLink>
                    </div>
                    <ExternalLink href={FOSSBILLING_ORDER_URL}>Manage FOSSBilling Subscription</ExternalLink>
                </div>
            </footer>

            <AddProductModal isOpen={isAddProductOpen} onClose={() => setIsAddProductOpen(false)} />
            <BillingModal isOpen={isBillingOpen} onClose={() => setIsBillingOpen(false)} />
            <StoreSwitcherModal
                isOpen={isStoreSwitcherOpen}
                onClose={() => setIsStoreSwitcherOpen(false)}
                onSwitched={handleStoreSwitched}
            />

            <Modal isOpen={isPlatformsOpen} onClose={() => setIsPlatformsOpen(false)} title="Supported Platforms">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minWidth: '360px' }}>
                    {PLATFORMS.map((item) => (
                        <div
                            key={item.id}
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: '1rem',
                                padding: '0.85rem',
                                border: '1px solid var(--wpds-color-border-subtle)',
                                borderRadius: '10px',
                                background: item.id === platform ? '#eff6ff' : '#ffffff',
                            }}
                        >
                            <div>
                                <div style={{ fontWeight: 600 }}>{item.name}</div>
                                <div style={{ fontSize: '0.82rem', color: 'var(--wpds-color-fg-secondary)' }}>{item.tagline}</div>
                            </div>
                            <span className={`platform-badge ${item.status === 'active' ? 'badge-active' : 'badge-soon'}`}>
                                {item.id === platform ? 'Connected' : item.badge}
                            </span>
                        </div>
                    ))}
                </div>
            </Modal>
        </div>
    );
};
