import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import {
    getCurrentHost,
    verifyFossBillingLicense,
    type LicenseState,
    type LicenseVerificationResult,
} from '../../services/billing';
import { sqliteWorkspace } from '../../db/sqliteWorkspace';

interface BillingContextType {
    license: LicenseState;
    isLicensed: boolean;
    isTrial: boolean;
    hasAccess: boolean;
    isVerifying: boolean;
    verifyAndActivate: (licenseKey: string, host?: string) => Promise<LicenseVerificationResult>;
    enableTrialMode: () => void;
    clearLicense: () => void;
}

const LICENSE_STORAGE_KEY = 'bulk_product_updater_license';

const DEFAULT_LICENSE: LicenseState = {
    mode: 'unlicensed',
    licenseKey: '',
    host: getCurrentHost(),
};

const BillingContext = createContext<BillingContextType | undefined>(undefined);

export const BillingProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [license, setLicense] = useState<LicenseState>(DEFAULT_LICENSE);
    const [isVerifying, setIsVerifying] = useState(false);

    useEffect(() => {
        const loadStoredLicense = () => {
            const dbRaw = sqliteWorkspace.isReady() ? sqliteWorkspace.getSetting(LICENSE_STORAGE_KEY) : null;
            const stored = dbRaw || localStorage.getItem(LICENSE_STORAGE_KEY);
            if (stored) {
                try {
                    const parsed: LicenseState = JSON.parse(stored);
                    if (parsed.mode === 'licensed' || parsed.mode === 'trial') {
                        setLicense(parsed);
                        if (!dbRaw && sqliteWorkspace.isReady()) {
                            sqliteWorkspace.saveSetting(LICENSE_STORAGE_KEY, stored);
                        }
                    }
                } catch (e) {
                    console.error('Failed to parse stored license state', e);
                    localStorage.removeItem(LICENSE_STORAGE_KEY);
                }
            }
        };

        loadStoredLicense();
        return sqliteWorkspace.subscribe(() => {
            if (sqliteWorkspace.isReady()) {
                loadStoredLicense();
            }
        });
    }, []);

    const persistLicense = (next: LicenseState) => {
        setLicense(next);
        if (next.mode === 'unlicensed') {
            localStorage.removeItem(LICENSE_STORAGE_KEY);
            if (sqliteWorkspace.isReady()) {
                sqliteWorkspace.saveSetting(LICENSE_STORAGE_KEY, '');
            }
        } else {
            const serialized = JSON.stringify(next);
            localStorage.setItem(LICENSE_STORAGE_KEY, serialized);
            if (sqliteWorkspace.isReady()) {
                sqliteWorkspace.saveSetting(LICENSE_STORAGE_KEY, serialized);
            }
        }
    };

    const verifyAndActivate = async (
        licenseKey: string,
        host: string = getCurrentHost()
    ): Promise<LicenseVerificationResult> => {
        setIsVerifying(true);
        try {
            const result = await verifyFossBillingLicense(licenseKey, host);
            if (result.valid) {
                persistLicense({
                    mode: 'licensed',
                    licenseKey: licenseKey.trim(),
                    host,
                    licensedTo: result.licensedTo,
                    expiresAt: result.expiresAt,
                    verifiedAt: new Date().toISOString(),
                    message: result.message,
                });
            }
            return result;
        } finally {
            setIsVerifying(false);
        }
    };

    const enableTrialMode = () => {
        persistLicense({
            mode: 'trial',
            licenseKey: '',
            host: getCurrentHost(),
            message: 'Running in free trial mode.',
        });
    };

    const clearLicense = () => {
        persistLicense({
            ...DEFAULT_LICENSE,
            host: getCurrentHost(),
        });
    };

    const isLicensed = license.mode === 'licensed';
    const isTrial = license.mode === 'trial';
    const hasAccess = isLicensed || isTrial;

    return (
        <BillingContext.Provider
            value={{
                license,
                isLicensed,
                isTrial,
                hasAccess,
                isVerifying,
                verifyAndActivate,
                enableTrialMode,
                clearLicense,
            }}
        >
            {children}
        </BillingContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useBilling = () => {
    const context = useContext(BillingContext);
    if (context === undefined) {
        throw new Error('useBilling must be used within a BillingProvider');
    }
    return context;
};
