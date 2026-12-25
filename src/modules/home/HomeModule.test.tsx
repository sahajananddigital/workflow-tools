import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HomeModule } from './HomeModule';

describe('HomeModule', () => {
    it('renders gateway header, SQLite controls, and all six module detail cards', () => {
        const onSelectModule = vi.fn();
        render(<HomeModule onSelectModule={onSelectModule} />);

        expect(screen.getByRole('heading', { name: 'Workflow Tools Gateway' })).toBeInTheDocument();
        expect(screen.getByText('Bulk Product Updater')).toBeInTheDocument();
        expect(screen.getByText('HR & Payroll Studio')).toBeInTheDocument();
        expect(screen.getByText('Project Cost Estimator')).toBeInTheDocument();
        expect(screen.getByText('Bulk SMS Dispatcher')).toBeInTheDocument();
        expect(screen.getByText('WhatsApp Bulk Sender')).toBeInTheDocument();
        expect(screen.getByText('Invitation Card Maker')).toBeInTheDocument();
        expect(screen.getByText('OpenWA REST Spec')).toBeInTheDocument();
        expect(screen.getByText('bpu_products_cache')).toBeInTheDocument();
        expect(screen.getByText('wa_contacts')).toBeInTheDocument();
    });

    it('filters modules by search query and launches selected module', () => {
        const onSelectModule = vi.fn();
        render(<HomeModule onSelectModule={onSelectModule} />);

        const search = screen.getByPlaceholderText(/Search modules/i);
        fireEvent.change(search, { target: { value: 'OpenWA' } });

        expect(screen.getByText('WhatsApp Bulk Sender')).toBeInTheDocument();
        expect(screen.queryByText('Invitation Card Maker')).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Open WhatsApp Bulk Sender/i }));
        expect(onSelectModule).toHaveBeenCalledWith('whatsapp');
    });
});
