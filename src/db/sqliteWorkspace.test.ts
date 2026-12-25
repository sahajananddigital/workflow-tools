import { describe, it, expect, beforeEach, vi } from 'vitest';
import { sqliteWorkspace } from './sqliteWorkspace';

describe('sqliteWorkspace', () => {
    beforeEach(() => {
        const tables: Record<string, unknown[][]> = {};
        const fakeDb = {
            run: vi.fn((sql: string, params: unknown[] = []) => {
                if (sql.includes('INSERT OR REPLACE INTO bpu_stores')) {
                    tables.bpu_stores = [params];
                } else if (sql.includes('INSERT OR REPLACE INTO bpu_products_cache')) {
                    tables.bpu_products_cache = tables.bpu_products_cache || [];
                    tables.bpu_products_cache.push(params);
                } else if (sql.includes('INSERT INTO bpu_edit_log')) {
                    tables.bpu_edit_log = tables.bpu_edit_log || [];
                    tables.bpu_edit_log.push(params);
                } else if (sql.includes('INSERT OR REPLACE INTO settings')) {
                    tables.settings = [params];
                }
            }),
            exec: vi.fn(() => []),
            prepare: vi.fn((sql: string) => {
                let idx = -1;
                let rows: Record<string, unknown>[] = [];
                if (sql.includes('FROM bpu_stores')) {
                    rows = (tables.bpu_stores || []).map((p) => ({
                        id: p[0],
                        platform: p[1],
                        store_url: p[2],
                        consumer_key: p[3],
                        consumer_secret: p[4],
                        label: p[5],
                        last_used_at: p[6],
                    }));
                } else if (sql.includes('FROM bpu_products_cache')) {
                    rows = (tables.bpu_products_cache || []).map((p) => ({
                        payload_json: p[2],
                    }));
                } else if (sql.includes('FROM bpu_edit_log')) {
                    rows = (tables.bpu_edit_log || []).map((p, i) => ({
                        id: i + 1,
                        store_id: p[0],
                        product_id: p[1],
                        field: p[2],
                        old_value: p[3],
                        new_value: p[4],
                        edited_at: '2026-12-25',
                    }));
                } else if (sql.includes('FROM settings')) {
                    rows = (tables.settings || []).map((p) => ({ value: p[1] }));
                }
                return {
                    bind: vi.fn(),
                    step: vi.fn(() => {
                        idx += 1;
                        return idx < rows.length;
                    }),
                    getAsObject: vi.fn(() => rows[idx] || {}),
                    free: vi.fn(),
                };
            }),
            export: vi.fn(() => new Uint8Array([1, 2, 3])),
        };
        sqliteWorkspace.setDatabaseForTesting(fakeDb as never, 'Unit Test DB');
    });

    it('stores and retrieves Bulk Product Updater stores, product cache, and edit logs', () => {
        sqliteWorkspace.upsertSavedStore({
            id: 'woocommerce::https://example.com::ck_1',
            platform: 'woocommerce',
            storeUrl: 'https://example.com',
            consumerKey: 'ck_1',
            consumerSecret: 'cs_1',
            lastUsedAt: '2026-12-25T00:00:00Z',
        });

        const stores = sqliteWorkspace.getSavedStores();
        expect(stores).toHaveLength(1);
        expect(stores[0].storeUrl).toBe('https://example.com');

        sqliteWorkspace.cacheProducts('woocommerce::https://example.com::ck_1', [
            {
                id: 10,
                name: 'Sample Tee',
                slug: 'sample-tee',
                permalink: 'https://example.com/product/sample-tee/',
                type: 'simple',
                status: 'publish',
                sku: 'TEE-10',
                price: '29.00',
                regular_price: '29.00',
                sale_price: '',
                stock_quantity: 5,
                stock_status: 'instock',
                manage_stock: true,
                description: '',
                short_description: '',
                images: [],
                meta_data: [],
            },
        ]);

        const cached = sqliteWorkspace.getCachedProducts('woocommerce::https://example.com::ck_1');
        expect(cached).toHaveLength(1);
        expect(cached[0].name).toBe('Sample Tee');

        sqliteWorkspace.logProductEdit(
            'woocommerce::https://example.com::ck_1',
            10,
            'regular_price',
            '29.00',
            '24.00',
        );
        const logs = sqliteWorkspace.getProductEditLogs('woocommerce::https://example.com::ck_1');
        expect(logs).toHaveLength(1);
        expect(logs[0].new_value).toBe('24.00');
    });
});
