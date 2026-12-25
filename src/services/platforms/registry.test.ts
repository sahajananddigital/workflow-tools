import { describe, it, expect } from 'vitest';
import { DEFAULT_PLATFORM, PLATFORMS, getPlatformAdapter, getPlatformDefinition, normalizeStoreUrl } from './registry';

describe('Platform Registry', () => {
    it('defaults to WooCommerce as active first platform', () => {
        expect(DEFAULT_PLATFORM).toBe('woocommerce');
        const woo = getPlatformDefinition('woocommerce');
        expect(woo.status).toBe('active');
        expect(woo.credentialFields).toHaveLength(3);
    });

    it('includes other upcoming platforms marked coming_soon', () => {
        const upcoming = PLATFORMS.filter((p) => p.status === 'coming_soon');
        expect(upcoming.map((p) => p.id)).toEqual(['shopify', 'magento', 'prestashop']);
    });

    it('returns an adapter for WooCommerce and throws for coming_soon platforms', () => {
        const adapter = getPlatformAdapter('woocommerce');
        expect(adapter.id).toBe('woocommerce');
        expect(() => getPlatformAdapter('shopify')).toThrow(/coming soon/i);
    });

    it('normalizes store URLs and builds WooCommerce REST API key creation URL', () => {
        expect(normalizeStoreUrl('example.com/')).toBe('https://example.com');
        expect(normalizeStoreUrl('http://local.test/shop/')).toBe('http://local.test/shop');
        expect(normalizeStoreUrl('   ')).toBeNull();

        const woo = getPlatformDefinition('woocommerce');
        expect(woo.getApiKeyCreationUrl?.('mystore.com/')).toBe(
            'https://mystore.com/wp-admin/admin.php?page=wc-settings&tab=advanced&section=keys&create-key=1'
        );
    });
});
