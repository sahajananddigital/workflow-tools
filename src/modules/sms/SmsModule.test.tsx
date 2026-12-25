import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SmsModule } from './SmsModule';

describe('SmsModule', () => {
    it('renders gateway configuration, template editor, and recipient upload step', () => {
        render(<SmsModule />);

        expect(screen.getByText('SMS Campaign Dispatcher')).toBeInTheDocument();
        expect(screen.getByLabelText('API URL')).toBeInTheDocument();
        expect(screen.getByLabelText('API Username')).toBeInTheDocument();
        expect(screen.getByLabelText('SMS Body')).toBeInTheDocument();
        expect(screen.getByText('Upload Recipient Spreadsheet')).toBeInTheDocument();
    });
});
