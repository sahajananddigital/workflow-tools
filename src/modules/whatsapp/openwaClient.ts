import axios from 'axios';

export type OpenWaApiFlavor = 'easy-api' | 'session-v2';

export interface OpenWaConfig {
    baseUrl: string;
    apiFlavor: OpenWaApiFlavor;
    sessionId: string;
    apiKey: string;
    defaultCountryCode: string;
}

export const DEFAULT_OPENWA_CONFIG: OpenWaConfig = {
    baseUrl: 'http://localhost:8002',
    apiFlavor: 'easy-api',
    sessionId: 'default',
    apiKey: '',
    defaultCountryCode: '91',
};

export interface OpenWaRequestSpec {
    url: string;
    method: 'POST';
    headers: Record<string, string>;
    body: Record<string, unknown>;
    chatId: string;
}

export interface OpenWaSendImageInput {
    dataUrl: string;
    filename: string;
}

export const normalizeOpenWaBaseUrl = (rawUrl: string): string => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return DEFAULT_OPENWA_CONFIG.baseUrl;
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
    return withProtocol.replace(/\/+$/, '');
};

export const formatOpenWaChatId = (rawPhone: string, defaultCountryCode = '91'): string => {
    const trimmed = rawPhone.trim();
    if (!trimmed) return '';
    if (trimmed.endsWith('@c.us') || trimmed.endsWith('@g.us')) {
        return trimmed;
    }

    const digits = trimmed.replace(/\D/g, '');
    if (!digits) return '';

    const cc = defaultCountryCode.replace(/\D/g, '');
    const fullDigits = digits.length === 10 && cc ? `${cc}${digits}` : digits;
    return `${fullDigits}@c.us`;
};

export const buildOpenWaHeaders = (apiKey?: string): Record<string, string> => {
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
    };
    const trimmedKey = apiKey?.trim();
    if (trimmedKey) {
        headers['X-API-Key'] = trimmedKey;
    }
    return headers;
};

export const buildOpenWaRequest = (
    config: OpenWaConfig,
    rawPhone: string,
    text: string,
    image?: OpenWaSendImageInput | null,
): OpenWaRequestSpec => {
    const base = normalizeOpenWaBaseUrl(config.baseUrl);
    const chatId = formatOpenWaChatId(rawPhone, config.defaultCountryCode);
    const headers = buildOpenWaHeaders(config.apiKey);

    if (config.apiFlavor === 'session-v2') {
        const session = encodeURIComponent(config.sessionId.trim() || 'default');
        if (image) {
            return {
                url: `${base}/api/sessions/${session}/messages/send-image`,
                method: 'POST',
                headers,
                chatId,
                body: {
                    chatId,
                    url: image.dataUrl,
                    filename: image.filename || 'attachment.png',
                    caption: text,
                },
            };
        }
        return {
            url: `${base}/api/sessions/${session}/messages/send-text`,
            method: 'POST',
            headers,
            chatId,
            body: {
                chatId,
                text,
            },
        };
    }

    if (image) {
        return {
            url: `${base}/sendImage`,
            method: 'POST',
            headers,
            chatId,
            body: {
                args: {
                    to: chatId,
                    file: image.dataUrl,
                    filename: image.filename || 'attachment.png',
                    caption: text,
                },
            },
        };
    }

    return {
        url: `${base}/sendText`,
        method: 'POST',
        headers,
        chatId,
        body: {
            args: {
                to: chatId,
                content: text,
            },
        },
    };
};

export const checkOpenWaHealth = async (
    config: OpenWaConfig,
): Promise<{ ok: boolean; statusText: string }> => {
    const base = normalizeOpenWaBaseUrl(config.baseUrl);
    const headers = buildOpenWaHeaders(config.apiKey);

    if (config.apiFlavor === 'session-v2') {
        const session = encodeURIComponent(config.sessionId.trim() || 'default');
        const res = await axios.get(`${base}/api/sessions/${session}`, {
            headers,
            timeout: 8000,
        });
        return {
            ok: res.status >= 200 && res.status < 300,
            statusText: `OpenWA Session "${config.sessionId || 'default'}" reachable (HTTP ${res.status})`,
        };
    }

    const res = await axios.post(
        `${base}/getHostNumber`,
        { args: {} },
        { headers, timeout: 8000 },
    );
    const respVal = (res.data as { response?: string } | undefined)?.response;
    return {
        ok: res.status >= 200 && res.status < 300,
        statusText: respVal
            ? `Connected to OpenWA host +${respVal}`
            : `OpenWA Easy API reachable (HTTP ${res.status})`,
    };
};

export const sendOpenWaMessage = async (
    config: OpenWaConfig,
    rawPhone: string,
    text: string,
    image?: OpenWaSendImageInput | null,
): Promise<{ chatId: string; status: number; response: unknown }> => {
    const spec = buildOpenWaRequest(config, rawPhone, text, image);
    if (!spec.chatId) {
        throw new Error(`Invalid recipient phone number: "${rawPhone}"`);
    }

    const res = await axios.post(spec.url, spec.body, {
        headers: spec.headers,
        timeout: 15000,
    });
    return {
        chatId: spec.chatId,
        status: res.status,
        response: res.data,
    };
};

export const fileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === 'string') {
                resolve(reader.result);
            } else {
                reject(new Error('Failed to encode file as data URL'));
            }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
    });
