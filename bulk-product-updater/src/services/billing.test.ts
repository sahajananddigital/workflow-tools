import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { verifyFossBillingLicense } from './billing';
import { FOSSBILLING_LICENSE_CHECK_URL } from '../config/billing';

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

    it('returns valid=true when FOSSBilling responds with result=true', async () => {
        mockPost.mockResolvedValueOnce({ data: { result: true, error: null } });

        const result = await verifyFossBillingLicense('BPU-TEST-1234', 'store.example.com');

        expect(result).toEqual({ valid: true, message: 'License verified successfully.' });
        expect(mockPost).toHaveBeenCalledWith(
            FOSSBILLING_LICENSE_CHECK_URL,
            expect.objectContaining({
                license: 'BPU-TEST-1234',
                host: 'store.example.com',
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

    it('handles network failures gracefully', async () => {
        mockPost.mockRejectedValueOnce(new Error('Network Error'));

        const result = await verifyFossBillingLicense('BPU-TEST-1234', 'store.example.com');

        expect(result.valid).toBe(false);
        expect(result.message).toMatch(/Unable to reach FOSSBilling license server/i);
    });
});
