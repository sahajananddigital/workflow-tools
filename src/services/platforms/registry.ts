import type { PlatformDefinition, PlatformId } from '../../types/platform';
import type { PlatformAdapter } from './types';
import { playgroundAdapter } from './playground';
import { woocommerceAdapter } from './woocommerce';

export const DEFAULT_PLATFORM: PlatformId = 'woocommerce';

export const normalizeStoreUrl = (rawUrl: string): string | null => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return null;

    const withProtocol =
        trimmed.startsWith('http://') || trimmed.startsWith('https://')
            ? trimmed
            : `https://${trimmed}`;

    try {
        const parsed = new URL(withProtocol);
        if (!parsed.hostname) return null;
        return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    } catch {
        return null;
    }
};

export const PLATFORMS: PlatformDefinition[] = [
    {
        id: 'woocommerce',
        name: 'WooCommerce',
        tagline: 'Bulk edit WordPress & WooCommerce store catalogs via REST API.',
        status: 'active',
        badge: 'Available Now',
        credentialFields: [
            {
                key: 'storeUrl',
                label: 'Store URL',
                type: 'url',
                placeholder: 'https://your-store.com',
                required: true,
            },
            {
                key: 'consumerKey',
                label: 'Consumer Key',
                type: 'text',
                placeholder: 'ck_xxxxxxxxxxxxxxxxxxxxxxxx',
                required: true,
            },
            {
                key: 'consumerSecret',
                label: 'Consumer Secret',
                type: 'password',
                placeholder: 'cs_xxxxxxxxxxxxxxxxxxxxxxxx',
                required: true,
            },
        ],
        setupSteps: [
            {
                title: 'Enter Store URL:',
                description: 'Start by entering your WooCommerce store address (e.g. https://your-store.com).',
            },
            {
                title: 'Generate REST API Keys:',
                description: 'Use the direct link provided to open WooCommerce -> Advanced -> REST API -> Add key.',
            },
            {
                title: 'Permissions:',
                description: 'Set permissions to Read/Write, generate the key, and paste your credentials.',
            },
        ],
        apiKeyHelpLabel: 'Create WooCommerce REST API Key',
        getApiKeyCreationUrl: (storeUrl: string) => {
            const normalized = normalizeStoreUrl(storeUrl);
            if (!normalized) return null;
            return `${normalized}/wp-admin/admin.php?page=wc-settings&tab=advanced&section=keys&create-key=1`;
        },
    },
    {
        id: 'shopify',
        name: 'Shopify',
        tagline: 'Manage Shopify products, variants, and inventory in bulk.',
        status: 'coming_soon',
        badge: 'Coming Soon',
        credentialFields: [],
        setupSteps: [
            {
                title: 'Shopify Support In Progress:',
                description: 'Admin API token connection and bulk variant editing are planned next.',
            },
        ],
    },
    {
        id: 'magento',
        name: 'Magento 2',
        tagline: 'Connect Adobe Commerce / Magento 2 catalogs with token auth.',
        status: 'coming_soon',
        badge: 'Coming Soon',
        credentialFields: [],
        setupSteps: [
            {
                title: 'Magento 2 Support In Progress:',
                description: 'REST API integration token support is on the multi-platform roadmap.',
            },
        ],
    },
    {
        id: 'prestashop',
        name: 'PrestaShop',
        tagline: 'Bulk update PrestaShop product listings via Webservice API.',
        status: 'coming_soon',
        badge: 'Coming Soon',
        credentialFields: [],
        setupSteps: [
            {
                title: 'PrestaShop Support In Progress:',
                description: 'Webservice API key adapter is planned for a future release.',
            },
        ],
    },
];

const PLAYGROUND_PLATFORM: PlatformDefinition = {
    id: 'playground',
    name: 'Live Playground',
    tagline: 'Interactive mock WooCommerce store with 24 sample products.',
    status: 'active',
    badge: 'Sandbox',
    credentialFields: [],
    setupSteps: [],
};

const ADAPTERS: Partial<Record<PlatformId, PlatformAdapter>> = {
    woocommerce: woocommerceAdapter,
    playground: playgroundAdapter,
};

export const getPlatformDefinition = (platformId: PlatformId = DEFAULT_PLATFORM): PlatformDefinition => {
    if (platformId === 'playground') return PLAYGROUND_PLATFORM;
    return PLATFORMS.find((p) => p.id === platformId) ?? PLATFORMS[0];
};

export const getPlatformAdapter = (platformId: PlatformId = DEFAULT_PLATFORM): PlatformAdapter => {
    const adapter = ADAPTERS[platformId];
    if (!adapter) {
        const def = getPlatformDefinition(platformId);
        throw new Error(`${def.name} integration is coming soon. Please use WooCommerce for now.`);
    }
    return adapter;
};
