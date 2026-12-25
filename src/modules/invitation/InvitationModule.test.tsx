import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InvitationModule } from './InvitationModule';

describe('InvitationModule', () => {
    it('renders occasion plan selector, event fields, and download actions', () => {
        render(<InvitationModule />);
        expect(screen.getByRole('heading', { name: 'Invitation Card Maker' })).toBeInTheDocument();
        expect(screen.getByLabelText('Occasion / Template Plan')).toBeInTheDocument();
        expect(screen.getByLabelText('Event Title')).toBeInTheDocument();
        expect(screen.getByLabelText('Date')).toBeInTheDocument();
        expect(screen.getByLabelText('Venue / Address')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Download PNG/i })).toBeInTheDocument();
    });

    it('updates defaults when switching occasion template plan', () => {
        render(<InvitationModule />);
        const select = screen.getByLabelText('Occasion / Template Plan') as HTMLSelectElement;
        fireEvent.change(select, { target: { value: 'celebration' } });
        expect((screen.getByLabelText('Event Title') as HTMLInputElement).value).toBe(
            'Together in Celebration',
        );
    });
});
