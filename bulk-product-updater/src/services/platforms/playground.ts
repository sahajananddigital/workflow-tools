import type { AuthCredentials } from '../../types/auth';
import type { MediaItem } from '../../types/media';
import type { Product, ProductAttribute, ProductsResponse, ProductVariation } from '../../types/product';
import type {
    BatchUpdatePayload,
    BatchUpdateVariationsPayload,
    GetProductsParams,
    MediaResponse,
    PlatformAdapter,
} from './types';

export const PLAYGROUND_STORE_URL = 'https://playground.demo.store';
const PLAYGROUND_STORAGE_KEY = 'bulk_product_updater_playground_data';

const makeSvgThumb = (label: string, bg: string, fg: string): string => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><rect width="120" height="120" rx="12" fill="${bg}"/><text x="60" y="66" font-family="sans-serif" font-size="18" font-weight="700" text-anchor="middle" fill="${fg}">${label}</text></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const SAMPLE_MEDIA: MediaItem[] = [
    {
        id: 101,
        date: '2026-01-10T10:00:00',
        guid: { rendered: makeSvgThumb('TEE', '#eff6ff', '#2563eb') },
        source_url: makeSvgThumb('TEE', '#eff6ff', '#2563eb'),
        media_details: {
            sizes: {
                thumbnail: { source_url: makeSvgThumb('TEE', '#eff6ff', '#2563eb') },
                medium: { source_url: makeSvgThumb('TEE', '#eff6ff', '#2563eb') },
                full: { source_url: makeSvgThumb('TEE', '#eff6ff', '#2563eb') },
            },
        },
        alt_text: 'Cotton T-Shirt',
        title: { rendered: 'Cotton T-Shirt' },
    },
    {
        id: 102,
        date: '2026-01-11T10:00:00',
        guid: { rendered: makeSvgThumb('KEY', '#ecfdf5', '#059669') },
        source_url: makeSvgThumb('KEY', '#ecfdf5', '#059669'),
        media_details: {
            sizes: {
                thumbnail: { source_url: makeSvgThumb('KEY', '#ecfdf5', '#059669') },
                medium: { source_url: makeSvgThumb('KEY', '#ecfdf5', '#059669') },
                full: { source_url: makeSvgThumb('KEY', '#ecfdf5', '#059669') },
            },
        },
        alt_text: 'Mechanical Keyboard',
        title: { rendered: 'Mechanical Keyboard' },
    },
    {
        id: 103,
        date: '2026-01-12T10:00:00',
        guid: { rendered: makeSvgThumb('MUG', '#fff7ed', '#ea580c') },
        source_url: makeSvgThumb('MUG', '#fff7ed', '#ea580c'),
        media_details: {
            sizes: {
                thumbnail: { source_url: makeSvgThumb('MUG', '#fff7ed', '#ea580c') },
                medium: { source_url: makeSvgThumb('MUG', '#fff7ed', '#ea580c') },
                full: { source_url: makeSvgThumb('MUG', '#fff7ed', '#ea580c') },
            },
        },
        alt_text: 'Ceramic Kettle',
        title: { rendered: 'Ceramic Kettle' },
    },
    {
        id: 104,
        date: '2026-01-13T10:00:00',
        guid: { rendered: makeSvgThumb('BAG', '#faf5ff', '#9333ea') },
        source_url: makeSvgThumb('BAG', '#faf5ff', '#9333ea'),
        media_details: {
            sizes: {
                thumbnail: { source_url: makeSvgThumb('BAG', '#faf5ff', '#9333ea') },
                medium: { source_url: makeSvgThumb('BAG', '#faf5ff', '#9333ea') },
                full: { source_url: makeSvgThumb('BAG', '#faf5ff', '#9333ea') },
            },
        },
        alt_text: 'Leather Sleeve',
        title: { rendered: 'Leather Sleeve' },
    },
];

const SEED_ITEMS: Array<{
    name: string;
    sku: string;
    regular_price: string;
    sale_price: string;
    stock_quantity: number;
    status: Product['status'];
    stock_status: Product['stock_status'];
    type: Product['type'];
    mediaIndex: number;
    attributes?: ProductAttribute[];
}> = [
    {
        name: 'Classic Cotton T-Shirt',
        sku: 'APP-TEE-001',
        regular_price: '29.00',
        sale_price: '24.00',
        stock_quantity: 45,
        status: 'publish',
        stock_status: 'instock',
        type: 'variable',
        mediaIndex: 0,
        attributes: [
            { name: 'Size', visible: true, variation: true, options: ['S', 'M', 'L'] },
            { name: 'Color', visible: true, variation: true, options: ['Navy', 'White'] },
        ],
    },
    { name: 'Wireless Mechanical Keyboard', sku: 'TECH-KB-002', regular_price: '149.00', sale_price: '129.00', stock_quantity: 18, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 1 },
    { name: 'Ceramic Pour-Over Kettle', sku: 'HOME-KTL-003', regular_price: '68.00', sale_price: '', stock_quantity: 32, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 2 },
    { name: 'Leather Laptop Sleeve (14")', sku: 'ACC-SLV-004', regular_price: '59.00', sale_price: '49.00', stock_quantity: 24, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 3 },
    { name: 'Stainless Insulated Bottle', sku: 'OUT-BTL-005', regular_price: '34.00', sale_price: '', stock_quantity: 60, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 2 },
    { name: 'Studio Monitor Headphones', sku: 'AUD-HP-006', regular_price: '199.00', sale_price: '169.00', stock_quantity: 12, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 1 },
    {
        name: 'Organic Linen Overshirt',
        sku: 'APP-SHT-007',
        regular_price: '79.00',
        sale_price: '',
        stock_quantity: 0,
        status: 'draft',
        stock_status: 'outofstock',
        type: 'variable',
        mediaIndex: 0,
        attributes: [{ name: 'Size', visible: true, variation: true, options: ['M', 'L', 'XL'] }],
    },
    { name: 'USB-C 8-in-1 Dock Hub', sku: 'TECH-HUB-008', regular_price: '89.00', sale_price: '74.00', stock_quantity: 27, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 1 },
    { name: 'Stoneware Espresso Cup Set', sku: 'HOME-CUP-009', regular_price: '42.00', sale_price: '', stock_quantity: 15, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 2 },
    { name: 'Minimalist Card Wallet', sku: 'ACC-WLT-010', regular_price: '39.00', sale_price: '32.00', stock_quantity: 40, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 3 },
    { name: 'Merino Wool Beanie', sku: 'APP-BNE-011', regular_price: '35.00', sale_price: '', stock_quantity: 5, status: 'publish', stock_status: 'onbackorder', type: 'simple', mediaIndex: 0 },
    { name: 'Ergonomic Vertical Mouse', sku: 'TECH-MSE-012', regular_price: '69.00', sale_price: '59.00', stock_quantity: 21, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 1 },
    { name: 'Bamboo Desk Organizer', sku: 'HOME-DSK-013', regular_price: '48.00', sale_price: '', stock_quantity: 14, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 2 },
    { name: 'Canvas Commuter Backpack', sku: 'ACC-BPK-014', regular_price: '119.00', sale_price: '99.00', stock_quantity: 9, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 3 },
    { name: 'Smart LED Desk Lamp', sku: 'TECH-LMP-015', regular_price: '84.00', sale_price: '', stock_quantity: 19, status: 'draft', stock_status: 'instock', type: 'simple', mediaIndex: 1 },
    {
        name: 'Weighted Fleece Hoodie',
        sku: 'APP-HDY-016',
        regular_price: '95.00',
        sale_price: '79.00',
        stock_quantity: 28,
        status: 'publish',
        stock_status: 'instock',
        type: 'variable',
        mediaIndex: 0,
        attributes: [{ name: 'Size', visible: true, variation: true, options: ['S', 'M', 'L'] }],
    },
    { name: 'Double-Wall Glass Carafe', sku: 'HOME-CRF-017', regular_price: '38.00', sale_price: '', stock_quantity: 16, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 2 },
    { name: 'Braided Magnetic Cable Pack', sku: 'ACC-CBL-018', regular_price: '25.00', sale_price: '19.00', stock_quantity: 75, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 1 },
    { name: 'Portable Bluetooth Speaker', sku: 'AUD-SPK-019', regular_price: '129.00', sale_price: '', stock_quantity: 11, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 1 },
    { name: 'Travel Cable Pouch', sku: 'ACC-PCH-020', regular_price: '28.00', sale_price: '', stock_quantity: 34, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 3 },
    { name: 'Matcha Whisk Starter Kit', sku: 'HOME-MTC-021', regular_price: '54.00', sale_price: '46.00', stock_quantity: 8, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 2 },
    { name: 'Heavyweight Canvas Tote', sku: 'ACC-TOT-022', regular_price: '32.00', sale_price: '', stock_quantity: 52, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 0 },
    { name: 'Aluminum Laptop Stand', sku: 'TECH-STD-023', regular_price: '58.00', sale_price: '49.00', stock_quantity: 23, status: 'private', stock_status: 'instock', type: 'simple', mediaIndex: 1 },
    { name: 'Aromatherapy Diffuser', sku: 'HOME-DIF-024', regular_price: '64.00', sale_price: '', stock_quantity: 17, status: 'publish', stock_status: 'instock', type: 'simple', mediaIndex: 2 },
];

interface PlaygroundStoreState {
    products: Product[];
    variations: Record<number, ProductVariation[]>;
    media: MediaItem[];
    nextProductId: number;
    nextVariationId: number;
    nextMediaId: number;
}

const buildVariationsForSeed = (
    productId: number,
    item: (typeof SEED_ITEMS)[number],
    startVarId: number
): { variations: ProductVariation[]; nextId: number } => {
    if (item.type !== 'variable' || !item.attributes?.length) {
        return { variations: [], nextId: startVarId };
    }

    const firstAttr = item.attributes[0];
    const secondAttr = item.attributes[1];
    const list: ProductVariation[] = [];
    let currentId = startVarId;

    firstAttr.options.forEach((opt, idx) => {
        const colorOpt = secondAttr ? secondAttr.options[idx % secondAttr.options.length] : undefined;
        const attrs = [{ name: firstAttr.name, option: opt }];
        if (secondAttr && colorOpt) {
            attrs.push({ name: secondAttr.name, option: colorOpt });
        }
        const skuSuffix = [opt, colorOpt].filter(Boolean).join('-').toUpperCase();
        list.push({
            id: currentId++,
            sku: `${item.sku}-${skuSuffix}`,
            price: item.sale_price || item.regular_price,
            regular_price: item.regular_price,
            sale_price: item.sale_price,
            stock_quantity: Math.max(0, Math.round(item.stock_quantity / firstAttr.options.length) + idx),
            stock_status: item.stock_status,
            manage_stock: true,
            status: item.status === 'draft' ? 'private' : 'publish',
            description: `${item.name} (${attrs.map((a) => `${a.name}: ${a.option}`).join(', ')})`,
            attributes: attrs,
        });
    });

    void productId;
    return { variations: list, nextId: currentId };
};

const buildInitialState = (): PlaygroundStoreState => {
    let nextVariationId = 1000;
    const variations: Record<number, ProductVariation[]> = {};

    const products: Product[] = SEED_ITEMS.map((item, idx) => {
        const id = idx + 1;
        const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        const mediaItem = SAMPLE_MEDIA[item.mediaIndex];

        const built = buildVariationsForSeed(id, item, nextVariationId);
        nextVariationId = built.nextId;
        if (built.variations.length > 0) {
            variations[id] = built.variations;
        }

        return {
            id,
            name: item.name,
            slug,
            permalink: `${PLAYGROUND_STORE_URL}/product/${slug}/`,
            type: item.type,
            status: item.status,
            sku: item.sku,
            price: item.sale_price || item.regular_price,
            regular_price: item.regular_price,
            sale_price: item.sale_price,
            stock_quantity: item.type === 'variable' ? null : item.stock_quantity,
            stock_status: item.stock_status,
            manage_stock: item.type !== 'variable',
            images: [{ id: mediaItem.id, src: mediaItem.source_url, alt: mediaItem.alt_text }],
            meta_data: [
                { id: id * 10 + 1, key: '_warehouse_bin', value: `A-${String(id).padStart(2, '0')}` },
                { id: id * 10 + 2, key: '_supplier_code', value: 'SD-DEMO' },
            ],
            short_description: `<p>${item.name} — ready to ship from demo catalog.</p>`,
            description: `<p><strong>${item.name}</strong> is part of the interactive Bulk Product Updater playground catalog.</p>`,
            attributes: item.attributes || [],
            variations: built.variations.map((v) => v.id),
        };
    });

    return {
        products,
        variations,
        media: [...SAMPLE_MEDIA],
        nextProductId: products.length + 1,
        nextVariationId,
        nextMediaId: 200,
    };
};

let memoryState: PlaygroundStoreState | null = null;

const loadState = (): PlaygroundStoreState => {
    if (memoryState) return memoryState;

    if (typeof window !== 'undefined' && window.localStorage) {
        const saved = window.localStorage.getItem(PLAYGROUND_STORAGE_KEY);
        if (saved) {
            try {
                const parsed = JSON.parse(saved) as PlaygroundStoreState;
                if (parsed && parsed.variations) {
                    memoryState = parsed;
                    return memoryState;
                }
            } catch {
                window.localStorage.removeItem(PLAYGROUND_STORAGE_KEY);
            }
        }
    }

    memoryState = buildInitialState();
    return memoryState;
};

const saveState = (state: PlaygroundStoreState): void => {
    memoryState = state;
    if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(PLAYGROUND_STORAGE_KEY, JSON.stringify(state));
    }
};

export const resetPlaygroundStore = (): void => {
    memoryState = buildInitialState();
    if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(PLAYGROUND_STORAGE_KEY);
    }
};

const resolveImageRefs = (state: PlaygroundStoreState, images?: Product['images']): Product['images'] => {
    if (!images) return [];
    return images.map((img) => {
        if (img.src) return img;
        const found = state.media.find((m) => m.id === img.id);
        return {
            id: img.id,
            src: found?.source_url || makeSvgThumb('IMG', '#f1f5f9', '#475569'),
            alt: found?.alt_text || 'Product image',
        };
    });
};

export const playgroundAdapter: PlatformAdapter = {
    id: 'playground',

    checkConnection: async (): Promise<boolean> => true,

    getProducts: async (
        _credentials: AuthCredentials,
        { page = 1, per_page = 20, search = '', status = '' }: GetProductsParams = {}
    ): Promise<ProductsResponse> => {
        const state = loadState();
        const query = search.trim().toLowerCase();

        const filtered = state.products.filter((product) => {
            const matchesSearch =
                !query ||
                product.name.toLowerCase().includes(query) ||
                product.sku.toLowerCase().includes(query);
            const matchesStatus = !status || product.status === status;
            return matchesSearch && matchesStatus;
        });

        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / per_page));
        const start = (page - 1) * per_page;
        const products = filtered.slice(start, start + per_page);

        return { products, total, totalPages };
    },

    createProduct: async (_credentials: AuthCredentials, data: Partial<Product>): Promise<Product> => {
        const state = loadState();
        const id = state.nextProductId;
        const name = data.name || `Demo Product ${id}`;
        const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        const type = data.type || 'simple';
        const attributes = data.attributes || [];

        const createdVariations: ProductVariation[] = [];
        let nextVariationId = state.nextVariationId;

        if (type === 'variable' && attributes.length > 0 && attributes[0].options.length > 0) {
            const attr = attributes[0];
            attr.options.forEach((opt) => {
                createdVariations.push({
                    id: nextVariationId++,
                    sku: `${data.sku || `DEMO-${id}`}-${opt.toUpperCase()}`,
                    price: data.sale_price || data.regular_price || '0.00',
                    regular_price: data.regular_price || '0.00',
                    sale_price: data.sale_price || '',
                    stock_quantity: data.stock_quantity ?? 10,
                    stock_status: data.stock_status || 'instock',
                    manage_stock: true,
                    status: 'publish',
                    attributes: [{ name: attr.name, option: opt }],
                });
            });
        }

        const newProduct: Product = {
            id,
            name,
            slug,
            permalink: `${PLAYGROUND_STORE_URL}/product/${slug}/`,
            type,
            status: data.status || 'publish',
            sku: data.sku || `DEMO-${String(id).padStart(3, '0')}`,
            price: data.sale_price || data.regular_price || '0.00',
            regular_price: data.regular_price || '0.00',
            sale_price: data.sale_price || '',
            stock_quantity: type === 'variable' ? null : (data.stock_quantity ?? 10),
            stock_status: data.stock_status || 'instock',
            manage_stock: type !== 'variable' ? (data.manage_stock ?? true) : false,
            images: resolveImageRefs(state, data.images),
            meta_data: data.meta_data || [],
            short_description: data.short_description || '',
            description: data.description || '',
            attributes,
            variations: createdVariations.map((v) => v.id),
        };

        const variations = { ...state.variations };
        if (createdVariations.length > 0) {
            variations[id] = createdVariations;
        }

        saveState({
            ...state,
            products: [newProduct, ...state.products],
            variations,
            nextProductId: id + 1,
            nextVariationId,
        });
        return newProduct;
    },

    updateProduct: async (
        _credentials: AuthCredentials,
        id: number,
        data: Partial<Product>
    ): Promise<Product> => {
        const state = loadState();
        let updatedProduct: Product | null = null;

        const products = state.products.map((product) => {
            if (product.id !== id) return product;
            const nextImages = data.images ? resolveImageRefs(state, data.images) : product.images;
            updatedProduct = {
                ...product,
                ...data,
                images: nextImages,
                price: data.sale_price || data.regular_price || product.price,
            };
            return updatedProduct;
        });

        if (!updatedProduct) {
            throw new Error(`Product ${id} not found in playground store.`);
        }

        saveState({ ...state, products });
        return updatedProduct;
    },

    batchUpdateProducts: async (_credentials: AuthCredentials, payload: BatchUpdatePayload) => {
        const state = loadState();
        let products = [...state.products];

        if (payload.update?.length) {
            const updateMap = new Map(payload.update.map((u) => [u.id, u]));
            products = products.map((product) => {
                const patch = updateMap.get(product.id);
                if (!patch) return product;
                return {
                    ...product,
                    ...patch,
                    images: patch.images ? resolveImageRefs(state, patch.images) : product.images,
                };
            });
        }

        if (payload.delete?.length) {
            const deleteSet = new Set(payload.delete);
            products = products.filter((p) => !deleteSet.has(p.id));
        }

        saveState({ ...state, products });
        return { update: payload.update || [] };
    },

    getProductVariations: async (_credentials: AuthCredentials, productId: number): Promise<ProductVariation[]> => {
        const state = loadState();
        return state.variations[productId] || [];
    },

    createProductVariation: async (
        _credentials: AuthCredentials,
        productId: number,
        data: Partial<ProductVariation>
    ): Promise<ProductVariation> => {
        const state = loadState();
        const varId = state.nextVariationId;
        const newVar: ProductVariation = {
            id: varId,
            sku: data.sku || `VAR-${productId}-${varId}`,
            price: data.sale_price || data.regular_price || '0.00',
            regular_price: data.regular_price || '0.00',
            sale_price: data.sale_price || '',
            stock_quantity: data.stock_quantity ?? 10,
            stock_status: data.stock_status || 'instock',
            manage_stock: data.manage_stock ?? true,
            status: data.status || 'publish',
            attributes: data.attributes || [],
        };

        const existing = state.variations[productId] || [];
        const nextList = [...existing, newVar];
        const products = state.products.map((p) =>
            p.id === productId ? { ...p, variations: nextList.map((v) => v.id) } : p
        );

        saveState({
            ...state,
            products,
            variations: {
                ...state.variations,
                [productId]: nextList,
            },
            nextVariationId: varId + 1,
        });
        return newVar;
    },

    updateProductVariation: async (
        _credentials: AuthCredentials,
        productId: number,
        variationId: number,
        data: Partial<ProductVariation>
    ): Promise<ProductVariation> => {
        const state = loadState();
        const existing = state.variations[productId] || [];
        let updated: ProductVariation | null = null;

        const nextList = existing.map((v) => {
            if (v.id !== variationId) return v;
            updated = {
                ...v,
                ...data,
                price: data.sale_price || data.regular_price || v.price,
            };
            return updated;
        });

        if (!updated) {
            throw new Error(`Variation ${variationId} not found for product ${productId}.`);
        }

        saveState({
            ...state,
            variations: {
                ...state.variations,
                [productId]: nextList,
            },
        });
        return updated;
    },

    batchUpdateProductVariations: async (
        _credentials: AuthCredentials,
        productId: number,
        payload: BatchUpdateVariationsPayload
    ) => {
        const state = loadState();
        let list = [...(state.variations[productId] || [])];

        if (payload.update?.length) {
            const updateMap = new Map(payload.update.map((u) => [u.id, u]));
            list = list.map((v) => {
                const patch = updateMap.get(v.id);
                if (!patch) return v;
                return {
                    ...v,
                    ...patch,
                    price: patch.sale_price || patch.regular_price || v.price,
                };
            });
        }

        if (payload.delete?.length) {
            const deleteSet = new Set(payload.delete);
            list = list.filter((v) => !deleteSet.has(v.id));
        }

        const products = state.products.map((p) =>
            p.id === productId ? { ...p, variations: list.map((v) => v.id) } : p
        );

        saveState({
            ...state,
            products,
            variations: {
                ...state.variations,
                [productId]: list,
            },
        });

        return { update: payload.update || [] };
    },

    getMedia: async (
        _credentials: AuthCredentials,
        page = 1,
        perPage = 20,
        search = ''
    ): Promise<MediaResponse> => {
        const state = loadState();
        const query = search.trim().toLowerCase();
        const filtered = state.media.filter(
            (m) => !query || m.title.rendered.toLowerCase().includes(query) || m.alt_text.toLowerCase().includes(query)
        );
        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / perPage));
        const start = (page - 1) * perPage;

        return {
            data: filtered.slice(start, start + perPage),
            total,
            totalPages,
        };
    },

    uploadMedia: async (_credentials: AuthCredentials, file: File): Promise<MediaItem> => {
        const state = loadState();
        const id = state.nextMediaId;
        const previewUrl = makeSvgThumb(file.name.slice(0, 4).toUpperCase() || 'IMG', '#dbeafe', '#1d4ed8');
        const newMedia: MediaItem = {
            id,
            date: new Date().toISOString(),
            guid: { rendered: previewUrl },
            source_url: previewUrl,
            media_details: {
                sizes: {
                    thumbnail: { source_url: previewUrl },
                    medium: { source_url: previewUrl },
                    full: { source_url: previewUrl },
                },
            },
            alt_text: file.name,
            title: { rendered: file.name },
        };

        saveState({
            ...state,
            media: [newMedia, ...state.media],
            nextMediaId: id + 1,
        });
        return newMedia;
    },
};
