import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../../App';
import { AuthProvider } from './AuthContext';
import { BillingProvider } from '../billing/BillingContext';
import { woocommerceAdapter } from '../../services/platforms/woocommerce';

const renderApp = () => {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });

    return render(
        <QueryClientProvider client={queryClient}>
            <BillingProvider>
                <AuthProvider>
                    <App />
                </AuthProvider>
            </BillingProvider>
        </QueryClientProvider>
    );
};

describe('Saved Stores & Store Key Switcher', () => {
    beforeEach(() => {
        localStorage.clear();
        window.history.replaceState({}, '', '/?module=bulk-product-updater');
        vi.restoreAllMocks();
    });

    it('saves stores on login, switches between stored keys in Dashboard, and reconnects from LoginForm', async () => {
        localStorage.setItem(
            'bulk_product_updater_license',
            JSON.stringify({ mode: 'trial', licenseKey: '', host: 'localhost' })
        );

        vi.spyOn(woocommerceAdapter, 'checkConnection').mockResolvedValue(true);
        vi.spyOn(woocommerceAdapter, 'getProducts').mockImplementation(async (creds) => {
            if (creds.storeUrl.includes('store-one')) {
                return {
                    products: [
                        {
                            id: 1,
                            name: 'Store One Shirt',
                            slug: 'store-one-shirt',
                            permalink: 'https://store-one.test/product/store-one-shirt/',
                            type: 'simple',
                            status: 'publish',
                            sku: 'S1-001',
                            price: '20.00',
                            regular_price: '20.00',
                            sale_price: '',
                            stock_quantity: 10,
                            stock_status: 'instock',
                            manage_stock: true,
                            images: [],
                            meta_data: [],
                            short_description: '',
                            description: '',
                        },
                    ],
                    total: 1,
                    totalPages: 1,
                };
            }

            return {
                products: [
                    {
                        id: 2,
                        name: 'Store Two Mug',
                        slug: 'store-two-mug',
                        permalink: 'https://store-two.test/product/store-two-mug/',
                        type: 'simple',
                        status: 'publish',
                        sku: 'S2-001',
                        price: '15.00',
                        regular_price: '15.00',
                        sale_price: '',
                        stock_quantity: 5,
                        stock_status: 'instock',
                        manage_stock: true,
                        images: [],
                        meta_data: [],
                        short_description: '',
                        description: '',
                    },
                ],
                total: 1,
                totalPages: 1,
            };
        });

        renderApp();

        // Connect Store One
        fireEvent.change(await screen.findByPlaceholderText('https://your-store.com'), {
            target: { value: 'https://store-one.test' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
        fireEvent.change(await screen.findByPlaceholderText('ck_xxxxxxxxxxxxxxxxxxxxxxxx'), {
            target: { value: 'ck_storeone_1111' },
        });
        fireEvent.change(screen.getByPlaceholderText('cs_xxxxxxxxxxxxxxxxxxxxxxxx'), {
            target: { value: 'cs_storeone_1111' },
        });
        fireEvent.click(screen.getByRole('button', { name: /Connect WooCommerce/i }));

        expect(await screen.findByDisplayValue('Store One Shirt')).toBeInTheDocument();

        // Open Store Switcher from Dashboard header and add Store Two
        fireEvent.click(screen.getByTitle('Switch store or API keys'));
        expect(await screen.findByText('Switch Store / API Keys')).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Add Store \/ API Key/i }));
        fireEvent.change(screen.getByPlaceholderText('https://another-store.com'), {
            target: { value: 'https://store-two.test' },
        });
        fireEvent.change(screen.getByPlaceholderText('e.g. Staging / Prod'), {
            target: { value: 'Staging' },
        });
        fireEvent.change(screen.getByPlaceholderText('ck_xxxxxxxxxxxxxxxxxxxxxxxx'), {
            target: { value: 'ck_storetwo_2222' },
        });
        fireEvent.change(screen.getByPlaceholderText('cs_xxxxxxxxxxxxxxxxxxxxxxxx'), {
            target: { value: 'cs_storetwo_2222' },
        });
        fireEvent.click(screen.getByRole('button', { name: /Save & Switch/i }));

        // Dashboard now displays Store Two's catalog
        expect(await screen.findByDisplayValue('Store Two Mug')).toBeInTheDocument();

        // Switch back to Store One using the saved key
        fireEvent.click(screen.getByTitle('Switch store or API keys'));
        fireEvent.click(await screen.findByRole('button', { name: 'Switch' }));

        expect(await screen.findByDisplayValue('Store One Shirt')).toBeInTheDocument();

        // Logout preserves saved stores on LoginForm and supports 1-click Use Key + Remove
        fireEvent.click(screen.getByRole('button', { name: /Logout/i }));
        expect(await screen.findByText('Saved Stores & API Keys')).toBeInTheDocument();
        expect(screen.getByText(/Staging — https:\/\/store-two\.test/i)).toBeInTheDocument();

        const useKeyButtons = screen.getAllByRole('button', { name: 'Use Key' });
        fireEvent.click(useKeyButtons[1]); // Store Two
        expect(await screen.findByDisplayValue('Store Two Mug')).toBeInTheDocument();
    });
});
