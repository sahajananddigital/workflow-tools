import { describe, it, expect, beforeEach } from 'vitest';
import { playgroundAdapter, PLAYGROUND_STORE_URL, resetPlaygroundStore } from './playground';

const DEMO_CREDS = {
    platform: 'playground' as const,
    storeUrl: PLAYGROUND_STORE_URL,
    consumerKey: 'ck_demo',
    consumerSecret: 'cs_demo',
};

describe('playgroundAdapter', () => {
    beforeEach(() => {
        resetPlaygroundStore();
    });

    it('paginates 24 seeded products across 2 pages', async () => {
        const page1 = await playgroundAdapter.getProducts(DEMO_CREDS, { page: 1, per_page: 20 });
        const page2 = await playgroundAdapter.getProducts(DEMO_CREDS, { page: 2, per_page: 20 });

        expect(page1.total).toBe(24);
        expect(page1.totalPages).toBe(2);
        expect(page1.products).toHaveLength(20);
        expect(page2.products).toHaveLength(4);
    });

    it('filters products by search term and status', async () => {
        const bySearch = await playgroundAdapter.getProducts(DEMO_CREDS, { search: 'keyboard' });
        expect(bySearch.products).toHaveLength(1);
        expect(bySearch.products[0].sku).toBe('TECH-KB-002');

        const byDraft = await playgroundAdapter.getProducts(DEMO_CREDS, { status: 'draft' });
        expect(byDraft.total).toBe(2);
    });

    it('creates, updates, batch-updates, and resets products cleanly', async () => {
        const created = await playgroundAdapter.createProduct(DEMO_CREDS, {
            name: 'Playground Test Hoodie',
            regular_price: '45.00',
            sku: 'PG-HDY-999',
        });
        expect(created.id).toBe(25);

        const updated = await playgroundAdapter.updateProduct(DEMO_CREDS, created.id, {
            sale_price: '39.00',
            stock_quantity: 99,
        });
        expect(updated.sale_price).toBe('39.00');
        expect(updated.price).toBe('39.00');
        expect(updated.stock_quantity).toBe(99);

        await playgroundAdapter.batchUpdateProducts(DEMO_CREDS, {
            update: [{ id: 1, status: 'draft', stock_status: 'outofstock' }],
        });
        const afterBatch = await playgroundAdapter.getProducts(DEMO_CREDS, { page: 1, per_page: 5 });
        const prod1 = afterBatch.products.find((p) => p.id === 1);
        expect(prod1?.status).toBe('draft');
        expect(prod1?.stock_status).toBe('outofstock');

        resetPlaygroundStore();
        const afterReset = await playgroundAdapter.getProducts(DEMO_CREDS, { page: 1, per_page: 20 });
        expect(afterReset.total).toBe(24);
    });

    it('lists and uploads media items in the mock gallery', async () => {
        const gallery = await playgroundAdapter.getMedia!(DEMO_CREDS, 1, 20, '');
        expect(gallery.total).toBe(4);

        const file = new File(['dummy'], 'banner-photo.png', { type: 'image/png' });
        const uploaded = await playgroundAdapter.uploadMedia!(DEMO_CREDS, file);
        expect(uploaded.title.rendered).toBe('banner-photo.png');

        const updatedGallery = await playgroundAdapter.getMedia!(DEMO_CREDS, 1, 20, 'banner');
        expect(updatedGallery.total).toBe(1);
    });

    it('supports variable product variations (get, create, update, batch update)', async () => {
        const existing = await playgroundAdapter.getProductVariations(DEMO_CREDS, 1);
        expect(existing).toHaveLength(3);
        expect(existing[0].attributes).toEqual([
            { name: 'Size', option: 'S' },
            { name: 'Color', option: 'Navy' },
        ]);

        const added = await playgroundAdapter.createProductVariation(DEMO_CREDS, 1, {
            sku: 'APP-TEE-001-XL',
            regular_price: '31.00',
            stock_quantity: 12,
            attributes: [{ name: 'Size', option: 'XL' }],
        });
        expect(added.sku).toBe('APP-TEE-001-XL');

        const updated = await playgroundAdapter.updateProductVariation(DEMO_CREDS, 1, added.id, {
            sale_price: '26.00',
        });
        expect(updated.sale_price).toBe('26.00');

        await playgroundAdapter.batchUpdateProductVariations(DEMO_CREDS, 1, {
            update: existing.map((v) => ({ id: v.id, regular_price: '33.00' })),
        });
        const afterBatch = await playgroundAdapter.getProductVariations(DEMO_CREDS, 1);
        expect(afterBatch.find((v) => v.id === existing[0].id)?.regular_price).toBe('33.00');

        const newVariable = await playgroundAdapter.createProduct(DEMO_CREDS, {
            name: 'Trail Running Jacket',
            type: 'variable',
            regular_price: '120.00',
            attributes: [{ name: 'Size', visible: true, variation: true, options: ['S', 'M'] }],
        });
        expect(newVariable.type).toBe('variable');
        expect(newVariable.variations).toHaveLength(2);
    });
});
