import axios, { type AxiosInstance } from 'axios';
import type { AuthCredentials } from '../../types/auth';
import type { MediaItem } from '../../types/media';
import type { Product, ProductsResponse, ProductVariation } from '../../types/product';
import type {
    BatchUpdatePayload,
    BatchUpdateVariationsPayload,
    GetProductsParams,
    MediaResponse,
    PlatformAdapter,
} from './types';

export const createWooCommerceClient = ({ storeUrl, consumerKey, consumerSecret }: AuthCredentials): AxiosInstance => {
    let baseURL = storeUrl;
    if (!baseURL.startsWith('http://') && !baseURL.startsWith('https://')) {
        baseURL = `https://${baseURL}`;
    }
    baseURL = baseURL.replace(/\/$/, '');
    baseURL = `${baseURL}/wp-json/wc/v3`;

    const authHeader = `Basic ${btoa(`${consumerKey}:${consumerSecret}`)}`;

    return axios.create({
        baseURL,
        headers: {
            Authorization: authHeader,
            'Content-Type': 'application/json',
        },
    });
};

export const getProducts = async (
    config: AuthCredentials,
    { page = 1, per_page = 20, search = '', status = '' }: GetProductsParams = {}
): Promise<ProductsResponse> => {
    const client = createWooCommerceClient(config);
    const params: Record<string, string | number> = { page, per_page };
    if (search) params.search = search;
    if (status) params.status = status;

    const response = await client.get<Product[]>('/products', { params });
    const total = parseInt(response.headers['x-wp-total'] || '0', 10);
    const totalPages = parseInt(response.headers['x-wp-totalpages'] || '0', 10);

    return {
        products: response.data,
        total,
        totalPages,
    };
};

export const createProduct = async (config: AuthCredentials, data: Partial<Product>): Promise<Product> => {
    const client = createWooCommerceClient(config);
    const response = await client.post<Product>('/products', data);
    return response.data;
};

export const updateProduct = async (config: AuthCredentials, id: number, data: Partial<Product>): Promise<Product> => {
    const client = createWooCommerceClient(config);
    const response = await client.put<Product>(`/products/${id}`, data);
    return response.data;
};

export const batchUpdateProducts = async (config: AuthCredentials, data: BatchUpdatePayload) => {
    const client = createWooCommerceClient(config);
    const response = await client.post('/products/batch', data);
    return response.data;
};

export const getProductVariations = async (
    config: AuthCredentials,
    productId: number
): Promise<ProductVariation[]> => {
    const client = createWooCommerceClient(config);
    const response = await client.get<ProductVariation[]>(`/products/${productId}/variations`, {
        params: { per_page: 100 },
    });
    return response.data;
};

export const createProductVariation = async (
    config: AuthCredentials,
    productId: number,
    data: Partial<ProductVariation>
): Promise<ProductVariation> => {
    const client = createWooCommerceClient(config);
    const response = await client.post<ProductVariation>(`/products/${productId}/variations`, data);
    return response.data;
};

export const updateProductVariation = async (
    config: AuthCredentials,
    productId: number,
    variationId: number,
    data: Partial<ProductVariation>
): Promise<ProductVariation> => {
    const client = createWooCommerceClient(config);
    const response = await client.put<ProductVariation>(`/products/${productId}/variations/${variationId}`, data);
    return response.data;
};

export const batchUpdateProductVariations = async (
    config: AuthCredentials,
    productId: number,
    data: BatchUpdateVariationsPayload
) => {
    const client = createWooCommerceClient(config);
    const response = await client.post(`/products/${productId}/variations/batch`, data);
    return response.data;
};

export const getMedia = async (
    config: AuthCredentials,
    page = 1,
    perPage = 20,
    search = ''
): Promise<MediaResponse> => {
    const client = createWooCommerceClient(config);
    const response = await client.get<MediaItem[]>('/../../wp/v2/media', {
        params: {
            page,
            per_page: perPage,
            search,
            media_type: 'image',
        },
    });
    return {
        data: response.data,
        total: parseInt(response.headers['x-wp-total'] || '0', 10),
        totalPages: parseInt(response.headers['x-wp-totalpages'] || '0', 10),
    };
};

export const uploadMedia = async (config: AuthCredentials, file: File): Promise<MediaItem> => {
    const client = createWooCommerceClient(config);
    const formData = new FormData();
    formData.append('file', file);

    const response = await client.post<MediaItem>('/../../wp/v2/media', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const checkConnection = async (credentials: AuthCredentials): Promise<boolean> => {
    try {
        const client = createWooCommerceClient(credentials);
        await client.get('/products', { params: { per_page: 1 } });
        return true;
    } catch (error) {
        console.error('Connection check failed:', error);
        return false;
    }
};

export const woocommerceAdapter: PlatformAdapter = {
    id: 'woocommerce',
    checkConnection,
    getProducts,
    createProduct,
    updateProduct,
    batchUpdateProducts,
    getProductVariations,
    createProductVariation,
    updateProductVariation,
    batchUpdateProductVariations,
    getMedia,
    uploadMedia,
};
