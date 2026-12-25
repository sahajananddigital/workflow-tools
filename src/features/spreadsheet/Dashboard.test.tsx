import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../../App';
import { AuthProvider } from '../auth/AuthContext';
import { BillingProvider } from '../billing/BillingContext';
import { resetPlaygroundStore } from '../../services/platforms/playground';

const renderPlaygroundApp = () => {
    window.history.replaceState({}, '', '/?playground=1');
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

describe('Dashboard live-user flows (Playground Mock Store)', () => {
    beforeEach(() => {
        localStorage.clear();
        resetPlaygroundStore();
    });

    it('loads 24 products, paginates, edits inline, creates a product, and resets demo data', async () => {
        renderPlaygroundApp();

        // Page 1 loads 20 products
        expect(await screen.findByDisplayValue('Classic Cotton T-Shirt')).toBeInTheDocument();
        expect(screen.getByText(/\(24 products\)/i)).toBeInTheDocument();

        // Inline edit on Classic Cotton T-Shirt -> blur saves to mock store
        const nameInput = screen.getByDisplayValue('Classic Cotton T-Shirt');
        fireEvent.change(nameInput, { target: { value: 'Classic Organic T-Shirt' } });
        fireEvent.blur(nameInput);

        await waitFor(() => {
            expect(screen.getByDisplayValue('Classic Organic T-Shirt')).toBeInTheDocument();
        });

        // Paginate to Page 2
        fireEvent.click(screen.getByRole('button', { name: 'Next' }));
        expect(await screen.findByDisplayValue('Matcha Whisk Starter Kit')).toBeInTheDocument();

        // Create a new product via Add Product Modal
        fireEvent.click(screen.getByRole('button', { name: /Add Product/i }));
        fireEvent.change(await screen.findByPlaceholderText('e.g. Blue T-Shirt'), {
            target: { value: 'Playground Bamboo Mug' },
        });
        fireEvent.change(screen.getByPlaceholderText('0.00'), {
            target: { value: '22.50' },
        });
        fireEvent.click(screen.getByRole('button', { name: /Create Product/i }));

        // Total increases to 25 and resets back to 24 on Reset Demo
        await waitFor(() => {
            expect(screen.getByText(/\(25 products\)/i)).toBeInTheDocument();
        });

        fireEvent.click(screen.getByRole('button', { name: /Reset Demo/i }));
        await waitFor(() => {
            expect(screen.getByText(/\(24 products\)/i)).toBeInTheDocument();
        });
        expect(await screen.findByDisplayValue('Classic Cotton T-Shirt')).toBeInTheDocument();
    });

    it('performs bulk status update on selected rows', async () => {
        renderPlaygroundApp();

        expect(await screen.findByDisplayValue('Classic Cotton T-Shirt')).toBeInTheDocument();

        const checkbox = screen.getByLabelText('Select product Classic Cotton T-Shirt');
        fireEvent.click(checkbox);

        expect(await screen.findByText('1 Selected')).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText('Bulk action'), { target: { value: 'set_status' } });
        fireEvent.change(await screen.findByLabelText('Status value'), { target: { value: 'draft' } });
        fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

        await waitFor(() => {
            expect(screen.queryByText('1 Selected')).not.toBeInTheDocument();
        });
    });

    it('expands variable product variations inline, bulk updates via modal, and creates a variable product', async () => {
        renderPlaygroundApp();

        expect(await screen.findByDisplayValue('Classic Cotton T-Shirt')).toBeInTheDocument();

        // Expand inline variations for Classic Cotton T-Shirt
        fireEvent.click(screen.getAllByRole('button', { name: 'Expand variations' })[0]);
        expect(await screen.findByText('Size: S · Color: Navy')).toBeInTheDocument();

        // Open VariationsModal via the Type column button ("variable (3)") on the first variable row
        fireEvent.click(screen.getAllByRole('button', { name: 'variable (3)' })[0]);
        expect(await screen.findByText('Variations — Classic Cotton T-Shirt')).toBeInTheDocument();

        // Bulk update sale price across all 3 variations
        fireEvent.change(screen.getByLabelText('Bulk Update Variations'), {
            target: { value: 'set_sale_price' },
        });
        fireEvent.change(screen.getByLabelText('Price'), { target: { value: '19.50' } });
        fireEvent.click(screen.getByRole('button', { name: /Apply to All \(3\)/i }));

        await waitFor(() => {
            expect(screen.getAllByDisplayValue('19.50').length).toBeGreaterThanOrEqual(3);
        });

        fireEvent.click(screen.getByRole('button', { name: 'Done' }));

        // Create a new variable product with Size options S, M
        fireEvent.click(screen.getByRole('button', { name: /Add Product/i }));
        fireEvent.change(await screen.findByPlaceholderText('e.g. Blue T-Shirt'), {
            target: { value: 'Denim Overshirt' },
        });
        fireEvent.change(screen.getByLabelText('Product Type'), { target: { value: 'variable' } });
        fireEvent.change(screen.getByLabelText('Attribute Options'), { target: { value: 'S, M' } });
        fireEvent.click(screen.getByRole('button', { name: /Create Product/i }));

        await waitFor(() => {
            expect(screen.getByText(/\(25 products\)/i)).toBeInTheDocument();
        });
        expect(await screen.findByDisplayValue('Denim Overshirt')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'variable (2)' })).toBeInTheDocument();
    });

    it('filters products by search query and changes rows per page', async () => {
        renderPlaygroundApp();

        expect(await screen.findByDisplayValue('Classic Cotton T-Shirt')).toBeInTheDocument();

        // Change rows per page to 10 -> 24 products across 3 pages
        fireEvent.change(screen.getByLabelText('Rows per page'), { target: { value: '10' } });
        await waitFor(() => {
            expect(screen.getByText((_, el) => el?.textContent === 'Showing page 1 of 3 (24 products)')).toBeInTheDocument();
        });
        expect(screen.queryByDisplayValue('Merino Wool Beanie')).not.toBeInTheDocument();

        // Search by name/SKU
        const searchInput = screen.getByPlaceholderText('Search by name or SKU...');
        fireEvent.change(searchInput, { target: { value: 'TECH-KB-002' } });

        await waitFor(() => {
            expect(screen.getByText((_, el) => el?.textContent === 'Showing page 1 of 1 (1 products)')).toBeInTheDocument();
        });
        expect(screen.getByDisplayValue('Wireless Mechanical Keyboard')).toBeInTheDocument();

        // Empty search shows empty state
        fireEvent.change(searchInput, { target: { value: 'NONEXISTENT-SKU-XYZ' } });
        expect(await screen.findByText('No matching products found.')).toBeInTheDocument();

        // Clear search restores 24 products
        fireEvent.change(searchInput, { target: { value: '' } });
        await waitFor(() => {
            expect(screen.getByText(/\(24 products\)/i)).toBeInTheDocument();
        });
    });
});
