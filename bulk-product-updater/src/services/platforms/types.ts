import type { AuthCredentials } from '../../types/auth';
import type { MediaItem } from '../../types/media';
import type { PlatformId } from '../../types/platform';
import type { Product, ProductsResponse, ProductVariation } from '../../types/product';

export interface GetProductsParams {
    page?: number;
    per_page?: number;
    search?: string;
    status?: string;
}

export interface BatchUpdatePayload {
    create?: Partial<Product>[];
    update?: (Partial<Product> & { id: number })[];
    delete?: number[];
}

export interface BatchUpdateVariationsPayload {
    create?: Partial<ProductVariation>[];
    update?: (Partial<ProductVariation> & { id: number })[];
    delete?: number[];
}

export interface MediaResponse {
    data: MediaItem[];
    total: number;
    totalPages: number;
}

export interface PlatformAdapter {
    id: PlatformId;
    checkConnection: (credentials: AuthCredentials) => Promise<boolean>;
    getProducts: (credentials: AuthCredentials, params: GetProductsParams) => Promise<ProductsResponse>;
    createProduct: (credentials: AuthCredentials, data: Partial<Product>) => Promise<Product>;
    updateProduct: (credentials: AuthCredentials, id: number, data: Partial<Product>) => Promise<Product>;
    batchUpdateProducts: (credentials: AuthCredentials, payload: BatchUpdatePayload) => Promise<unknown>;
    getProductVariations: (credentials: AuthCredentials, productId: number) => Promise<ProductVariation[]>;
    createProductVariation: (
        credentials: AuthCredentials,
        productId: number,
        data: Partial<ProductVariation>
    ) => Promise<ProductVariation>;
    updateProductVariation: (
        credentials: AuthCredentials,
        productId: number,
        variationId: number,
        data: Partial<ProductVariation>
    ) => Promise<ProductVariation>;
    batchUpdateProductVariations: (
        credentials: AuthCredentials,
        productId: number,
        payload: BatchUpdateVariationsPayload
    ) => Promise<unknown>;
    getMedia?: (credentials: AuthCredentials, page?: number, perPage?: number, search?: string) => Promise<MediaResponse>;
    uploadMedia?: (credentials: AuthCredentials, file: File) => Promise<MediaItem>;
}
