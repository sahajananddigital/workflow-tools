import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios from 'axios';
import App from '../../App';
import { AuthProvider } from './AuthContext';
import { BillingProvider } from '../billing/BillingContext';
import { resetPlaygroundStore } from '../../services/platforms/playground';

vi.mock('axios', async (importOriginal) => {
    const actual = await importOriginal<typeof import('axios')>();
    return {
        ...actual,
        default: {
            ...actual.default,
            post: vi.fn(),
            create: actual.default.create,
            isAxiosError: actual.default.isAxiosError,
        },
    };
});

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

describe('LoginForm 3-step onboarding & Playground launch', () => {
    beforeEach(() => {
        localStorage.clear();
        window.history.replaceState({}, '', '/?module=bulk-product-updater');
        resetPlaygroundStore();
        vi.clearAllMocks();
    });

    it('walks from Store URL (Step 1) to REST API link (Step 2) to FOSSBilling error (Step 3)', async () => {
        const mockPost = axios.post as unknown as ReturnType<typeof vi.fn>;
        mockPost.mockResolvedValueOnce({
            data: { result: null, error: { message: 'License key is invalid or expired.', code: 400 } },
        });

        renderApp();

        // Step 1: Enter bare Store URL
        const storeInput = await screen.findByPlaceholderText('https://your-store.com');
        fireEvent.change(storeInput, { target: { value: 'mystore.com' } });
        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

        // Step 2: Shows normalized Store URL and WooCommerce REST API creation link
        expect(await screen.findByText('https://mystore.com')).toBeInTheDocument();
        const apiLink = screen.getByRole('link', { name: /Create WooCommerce REST API Key/i });
        expect(apiLink).toHaveAttribute(
            'href',
            'https://mystore.com/wp-admin/admin.php?page=wc-settings&tab=advanced&section=keys&create-key=1'
        );

        fireEvent.change(screen.getByPlaceholderText('ck_xxxxxxxxxxxxxxxxxxxxxxxx'), {
            target: { value: 'ck_test_key' },
        });
        fireEvent.change(screen.getByPlaceholderText('cs_xxxxxxxxxxxxxxxxxxxxxxxx'), {
            target: { value: 'cs_test_secret' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

        // Step 3: Enter invalid license key -> displays FOSSBilling error notice
        const licenseInput = await screen.findByPlaceholderText('Enter your license key');
        fireEvent.change(licenseInput, { target: { value: 'INVALID-KEY' } });
        fireEvent.click(screen.getByRole('button', { name: /Activate & Connect/i }));

        expect(await screen.findAllByText(/License key is invalid or expired\./i)).not.toHaveLength(0);
    });

    it('switches to Coming Soon notice for Shopify and launches Live Playground in one click', async () => {
        renderApp();

        fireEvent.click(await screen.findByRole('button', { name: /Shopify/i }));
        expect(await screen.findAllByText(/Shopify integration is coming soon/i)).not.toHaveLength(0);

        fireEvent.click(screen.getByRole('button', { name: /Use WooCommerce Now/i }));
        fireEvent.click(await screen.findByRole('button', { name: /Try Live Playground/i }));

        await waitFor(() => {
            expect(screen.getByDisplayValue('Classic Cotton T-Shirt')).toBeInTheDocument();
        });
        expect(screen.getByRole('button', { name: 'Live Playground' })).toBeInTheDocument();
    });
});
