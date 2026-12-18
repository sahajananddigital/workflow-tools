import axios from 'axios';
import { APP_VERSION, getLicenseCheckUrl } from '../config/billing';

export type LicenseMode = 'licensed' | 'trial' | 'unlicensed';

export interface LicenseState {
    mode: LicenseMode;
    licenseKey: string;
    host: string;
    licensedTo?: string;
    expiresAt?: string;
    verifiedAt?: string;
    message?: string;
}

export interface LicenseVerificationResult {
    valid: boolean;
    message: string;
    licensedTo?: string;
    expiresAt?: string;
}

interface FossBillingLicenseResult {
    valid?: boolean;
    licensed_to?: string;
    expires_at?: string;
}

interface FossBillingApiResponse {
    result: boolean | FossBillingLicenseResult | null;
    error: {
        message?: string;
        code?: number;
    } | null;
}

export const getCurrentHost = (): string => {
    if (typeof window !== 'undefined' && window.location?.hostname) {
        return window.location.hostname;
    }
    return 'localhost';
};

export const getCurrentPath = (): string => {
    if (typeof window !== 'undefined' && window.location?.pathname) {
        return window.location.pathname;
    }
    return '/';
};

export const verifyFossBillingLicense = async (
    licenseKey: string,
    host: string = getCurrentHost(),
    path: string = getCurrentPath()
): Promise<LicenseVerificationResult> => {
    const trimmedKey = licenseKey.trim();
    if (!trimmedKey) {
        return { valid: false, message: 'Please enter a valid license key.' };
    }

    try {
        const response = await axios.post<FossBillingApiResponse>(
            getLicenseCheckUrl(),
            {
                license: trimmedKey,
                host,
                version: APP_VERSION,
                ip: '0.0.0.0',
                path,
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                },
            }
        );

        const data = response.data;
        if (data?.error) {
            return {
                valid: false,
                message: data.error.message || 'License key is invalid or expired.',
            };
        }

        if (data?.result === true) {
            return {
                valid: true,
                message: 'License verified successfully.',
            };
        }

        if (data?.result && typeof data.result === 'object' && data.result.valid !== false) {
            return {
                valid: true,
                message: data.result.licensed_to
                    ? `License verified for ${data.result.licensed_to}.`
                    : 'License verified successfully.',
                licensedTo: data.result.licensed_to,
                expiresAt: data.result.expires_at,
            };
        }

        return {
            valid: false,
            message: 'License key is invalid or expired.',
        };
    } catch (error) {
        if (axios.isAxiosError(error)) {
            const apiMessage = (error.response?.data as FossBillingApiResponse | undefined)?.error?.message;
            if (apiMessage) {
                return { valid: false, message: apiMessage };
            }
        }
        return {
            valid: false,
            message:
                'Blocked by CORS or network error reaching server.sahajananddigital.in. Enable Access-Control-Allow-Origin on the FOSSBilling server (or run via npm run dev proxy).',
        };
    }
};
