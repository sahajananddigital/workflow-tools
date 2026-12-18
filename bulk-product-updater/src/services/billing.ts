import axios from 'axios';
import { APP_VERSION, FOSSBILLING_LICENSE_CHECK_URL } from '../config/billing';

export type LicenseMode = 'licensed' | 'trial' | 'unlicensed';

export interface LicenseState {
    mode: LicenseMode;
    licenseKey: string;
    host: string;
    verifiedAt?: string;
    message?: string;
}

export interface LicenseVerificationResult {
    valid: boolean;
    message: string;
}

interface FossBillingApiResponse {
    result: unknown;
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

export const verifyFossBillingLicense = async (
    licenseKey: string,
    host: string = getCurrentHost()
): Promise<LicenseVerificationResult> => {
    const trimmedKey = licenseKey.trim();
    if (!trimmedKey) {
        return { valid: false, message: 'Please enter a valid license key.' };
    }

    try {
        const response = await axios.post<FossBillingApiResponse>(
            FOSSBILLING_LICENSE_CHECK_URL,
            {
                license: trimmedKey,
                host,
                version: APP_VERSION,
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

        if (data?.result) {
            return {
                valid: true,
                message: 'License verified successfully.',
            };
        }

        return {
            valid: false,
            message: 'Unexpected response from FOSSBilling license server.',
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
            message: 'Unable to reach FOSSBilling license server. Check your network or server CORS configuration.',
        };
    }
};
