import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
    createWooCommerceClient,
    createProduct,
    getProductVariations,
    createProductVariation,
    updateProductVariation,
    batchUpdateProductVariations,
} from './woocommerce';
import axios from 'axios';

const { mockGet, mockPost, mockPut } = vi.hoisted(() => ({
    mockGet: vi.fn(),
    mockPost: vi.fn(),
    mockPut: vi.fn(),
}));

vi.mock('axios', () => ({
    default: {
        create: vi.fn((config?: { baseURL?: string; headers?: Record<string, string> }) => ({
            defaults: {
                headers: config?.headers ?? {},
                baseURL: config?.baseURL ?? '',
            },
            post: mockPost,
            get: mockGet,
            put: mockPut,
        })),
    },
}));

describe('createWooCommerceClient', () => {
    it('should create an axios instance with correct baseURL', () => {
        const credentials = {
            storeUrl: 'example.com',
            consumerKey: 'ck_123',
            consumerSecret: 'cs_123',
        };
        const client = createWooCommerceClient(credentials);
        expect(client.defaults.baseURL).toBe('https://example.com/wp-json/wc/v3');
    });

    it('should handle storeUrl with http protocol', () => {
        const credentials = {
            storeUrl: 'http://local.test',
            consumerKey: 'ck_123',
            consumerSecret: 'cs_123',
        };
        const client = createWooCommerceClient(credentials);
        expect(client.defaults.baseURL).toBe('http://local.test/wp-json/wc/v3');
    });

    it('should correctly encode headers', () => {
        const credentials = {
            storeUrl: 'example.com',
            consumerKey: 'ck_123',
            consumerSecret: 'cs_123',
        };
        const client = createWooCommerceClient(credentials);
        expect(client.defaults.headers.Authorization).toContain('Basic Y2tfMTIzOmNzXzEyMw==');
    });
});

describe('Service Functions', () => {
    const mockCredentials = {
        storeUrl: 'example.com',
        consumerKey: 'ck_123',
        consumerSecret: 'cs_123',
        isAuthenticated: true,
    };

    beforeEach(() => {
        vi.clearAllMocks();
        void axios;
    });

    it('should create a product', async () => {
        const newProduct = { name: 'New Product', regular_price: '100' };
        mockPost.mockResolvedValue({ data: { id: 123, ...newProduct } });

        const result = await createProduct(mockCredentials, newProduct);

        expect(result).toEqual({ id: 123, ...newProduct });
        expect(mockPost).toHaveBeenCalledWith('/products', newProduct);
    });

    it('should fetch, create, update, and batch update product variations', async () => {
        mockGet.mockResolvedValueOnce({ data: [{ id: 501, sku: 'TEE-S', regular_price: '25.00' }] });
        const list = await getProductVariations(mockCredentials, 10);
        expect(list).toHaveLength(1);
        expect(mockGet).toHaveBeenCalledWith('/products/10/variations', { params: { per_page: 100 } });

        mockPost.mockResolvedValueOnce({ data: { id: 502, sku: 'TEE-M', regular_price: '25.00' } });
        const created = await createProductVariation(mockCredentials, 10, { sku: 'TEE-M', regular_price: '25.00' });
        expect(created.id).toBe(502);
        expect(mockPost).toHaveBeenCalledWith('/products/10/variations', { sku: 'TEE-M', regular_price: '25.00' });

        mockPut.mockResolvedValueOnce({ data: { id: 502, regular_price: '27.00' } });
        const updated = await updateProductVariation(mockCredentials, 10, 502, { regular_price: '27.00' });
        expect(updated.regular_price).toBe('27.00');
        expect(mockPut).toHaveBeenCalledWith('/products/10/variations/502', { regular_price: '27.00' });

        mockPost.mockResolvedValueOnce({ data: { update: [{ id: 501 }, { id: 502 }] } });
        await batchUpdateProductVariations(mockCredentials, 10, {
            update: [
                { id: 501, stock_status: 'outofstock' },
                { id: 502, stock_status: 'outofstock' },
            ],
        });
        expect(mockPost).toHaveBeenCalledWith('/products/10/variations/batch', {
            update: [
                { id: 501, stock_status: 'outofstock' },
                { id: 502, stock_status: 'outofstock' },
            ],
        });
    });
});
