import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { verifyFossBillingLicense } from './billing';
import { getLicenseCheckUrl } from '../config/billing';

vi.mock('axios', () => ({
    default: {
        post: vi.fn(),
        isAxiosError: vi.fn((err) => Boolean(err && err.isAxiosError)),
    },
}));

describe('verifyFossBillingLicense', () => {
    const mockPost = axios.post as unknown as ReturnType<typeof vi.fn>;

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('rejects empty license keys without making a network request', async () => {
        const result = await verifyFossBillingLicense('   ');
        expect(result.valid).toBe(false);
        expect(mockPost).not.toHaveBeenCalled();
    });

    it('returns valid=true when FOSSBilling responds with license metadata object', async () => {
        mockPost.mockResolvedValueOnce({
            data: {
                result: {
                    licensed_to: 'Sahajanand Digital',
                    expires_at: '2027-12-18 13:00:08',
                    valid: true,
                },
                error: null,
            },
        });

        const result = await verifyFossBillingLicense('WBUPOLR-OFY7-1DE3', 'store.example.com', '/');

        expect(result).toEqual({
            valid: true,
            message: 'License verified for Sahajanand Digital.',
            licensedTo: 'Sahajanand Digital',
            expiresAt: '2027-12-18 13:00:08',
        });
        expect(mockPost).toHaveBeenCalledWith(
            getLicenseCheckUrl(),
            expect.objectContaining({
                license: 'WBUPOLR-OFY7-1DE3',
                host: 'store.example.com',
                ip: '0.0.0.0',
                path: '/',
            }),
            expect.any(Object)
        );
    });

    it('returns error message when FOSSBilling responds with an error object', async () => {
        mockPost.mockResolvedValueOnce({
            data: { result: null, error: { message: 'License key is invalid or expired.', code: 400 } },
        });

        const result = await verifyFossBillingLicense('BAD-KEY', 'store.example.com');

        expect(result).toEqual({ valid: false, message: 'License key is invalid or expired.' });
    });

    it('handles CORS or network failures gracefully', async () => {
        mockPost.mockRejectedValueOnce(new Error('Network Error'));

        const result = await verifyFossBillingLicense('WBUPOLR-OFY7-1DE3', 'store.example.com');

        expect(result.valid).toBe(false);
        expect(result.message).toMatch(/Blocked by CORS or network error/i);
    });
});
