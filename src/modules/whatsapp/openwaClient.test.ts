import axios from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
    DEFAULT_OPENWA_CONFIG,
    buildOpenWaRequest,
    formatOpenWaChatId,
    sendOpenWaMessage,
    type OpenWaConfig,
} from './openwaClient';

vi.mock('axios', () => ({
    default: {
        post: vi.fn(),
        get: vi.fn(),
    },
}));

describe('openwaClient (@open-wa/wa-automate REST spec)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('normalizes phone numbers to OpenWA @c.us chat IDs and preserves @g.us group IDs', () => {
        expect(formatOpenWaChatId('9876543210', '91')).toBe('919876543210@c.us');
        expect(formatOpenWaChatId('+91 98765-43210', '91')).toBe('919876543210@c.us');
        expect(formatOpenWaChatId('120363022222222222@g.us', '91')).toBe(
            '120363022222222222@g.us',
        );
    });

    it('builds OpenWA Easy API /sendText and /sendImage requests with X-API-Key header', () => {
        const config: OpenWaConfig = {
            ...DEFAULT_OPENWA_CONFIG,
            baseUrl: 'http://localhost:8002/',
            apiKey: 'owa_k1_secret',
        };

        const textReq = buildOpenWaRequest(config, '9876543210', 'Hello OpenWA');
        expect(textReq.url).toBe('http://localhost:8002/sendText');
        expect(textReq.headers['X-API-Key']).toBe('owa_k1_secret');
        expect(textReq.body).toEqual({
            args: {
                to: '919876543210@c.us',
                content: 'Hello OpenWA',
            },
        });

        const imgReq = buildOpenWaRequest(config, '9876543210', 'See banner', {
            dataUrl: 'data:image/png;base64,AAA',
            filename: 'banner.png',
        });
        expect(imgReq.url).toBe('http://localhost:8002/sendImage');
        expect(imgReq.body).toEqual({
            args: {
                to: '919876543210@c.us',
                file: 'data:image/png;base64,AAA',
                filename: 'banner.png',
                caption: 'See banner',
            },
        });
    });

    it('builds OpenWA Multi-Session v2 requests with /api/sessions/{id}/messages/* paths', () => {
        const config: OpenWaConfig = {
            baseUrl: 'http://localhost:2785',
            apiFlavor: 'session-v2',
            sessionId: 'sales-desk',
            apiKey: 'key_123',
            defaultCountryCode: '1',
        };

        const req = buildOpenWaRequest(config, '4155550199', 'Order update');
        expect(req.url).toBe('http://localhost:2785/api/sessions/sales-desk/messages/send-text');
        expect(req.body).toEqual({
            chatId: '14155550199@c.us',
            text: 'Order update',
        });
    });

    it('dispatches HTTP POST to OpenWA endpoint in sendOpenWaMessage', async () => {
        const mockPost = axios.post as unknown as ReturnType<typeof vi.fn>;
        mockPost.mockResolvedValueOnce({ status: 200, data: { success: true, response: 'msg_1' } });

        const res = await sendOpenWaMessage(
            { ...DEFAULT_OPENWA_CONFIG, apiKey: 'my_key' },
            '9876543210',
            'Hi!',
        );

        expect(mockPost).toHaveBeenCalledWith(
            'http://localhost:8002/sendText',
            { args: { to: '919876543210@c.us', content: 'Hi!' } },
            expect.objectContaining({
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-Key': 'my_key',
                },
            }),
        );
        expect(res.chatId).toBe('919876543210@c.us');
        expect(res.status).toBe(200);
    });
});
