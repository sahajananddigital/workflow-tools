export type PlatformId = 'woocommerce' | 'shopify' | 'magento' | 'prestashop' | 'playground';

export type PlatformStatus = 'active' | 'coming_soon';

export interface PlatformCredentialField {
    key: 'storeUrl' | 'consumerKey' | 'consumerSecret';
    label: string;
    type: 'url' | 'text' | 'password';
    placeholder: string;
    required: boolean;
}

export interface PlatformStep {
    title: string;
    description: string;
}

export interface PlatformDefinition {
    id: PlatformId;
    name: string;
    tagline: string;
    status: PlatformStatus;
    badge?: string;
    credentialFields: PlatformCredentialField[];
    setupSteps: PlatformStep[];
    apiKeyHelpLabel?: string;
    getApiKeyCreationUrl?: (storeUrl: string) => string | null;
}
