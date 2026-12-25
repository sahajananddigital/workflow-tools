export interface ProductAttribute {
    id?: number;
    name: string;
    position?: number;
    visible?: boolean;
    variation?: boolean;
    options: string[];
}

export interface ProductVariationAttribute {
    id?: number;
    name: string;
    option: string;
}

export interface ProductVariation {
    id: number;
    sku: string;
    price: string;
    regular_price: string;
    sale_price: string;
    stock_quantity: number | null;
    stock_status: 'instock' | 'outofstock' | 'onbackorder';
    manage_stock: boolean;
    status: 'publish' | 'private' | 'draft';
    description?: string;
    image?: { id: number; src: string; alt?: string } | null;
    attributes: ProductVariationAttribute[];
}

export interface Product {
    id: number;
    name: string;
    slug: string;
    permalink: string;
    type: 'simple' | 'variable' | 'grouped' | 'external';
    status: 'publish' | 'draft' | 'pending' | 'private';
    sku: string;
    price: string;
    regular_price: string;
    sale_price: string;
    stock_quantity: number | null;
    stock_status: 'instock' | 'outofstock' | 'onbackorder';
    manage_stock: boolean;
    images: { id: number; src: string; alt: string }[];
    meta_data: { id?: number; key: string; value: unknown }[];
    short_description: string;
    description: string;
    attributes?: ProductAttribute[];
    variations?: number[];
}

export interface ProductsResponse {
    products: Product[];
    total: number;
    totalPages: number;
}
