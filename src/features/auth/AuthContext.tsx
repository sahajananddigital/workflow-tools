import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { AuthCredentials, AuthState, SavedStore } from '../../types/auth';
import { PLAYGROUND_STORE_URL } from '../../services/platforms/playground';
import { DEFAULT_PLATFORM, getPlatformAdapter, normalizeStoreUrl } from '../../services/platforms/registry';
import { sqliteWorkspace } from '../../db/sqliteWorkspace';

interface AuthContextType extends AuthState {
    savedStores: SavedStore[];
    login: (credentials: AuthCredentials) => Promise<boolean>;
    switchStore: (storeId: string) => Promise<boolean>;
    removeSavedStore: (storeId: string) => void;
    enterPlayground: () => Promise<boolean>;
    logout: () => void;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'bulk_product_updater_auth';
const SAVED_STORES_KEY = 'bulk_product_updater_saved_stores';
const LEGACY_STORAGE_KEY = 'wc_bulk_editor_auth';

const PLAYGROUND_CREDENTIALS: AuthCredentials = {
    platform: 'playground',
    storeUrl: PLAYGROUND_STORE_URL,
    consumerKey: 'ck_playground_demo',
    consumerSecret: 'cs_playground_demo',
};

const buildStoreId = (credentials: Pick<AuthCredentials, 'platform' | 'storeUrl' | 'consumerKey'>): string => {
    const platform = credentials.platform ?? DEFAULT_PLATFORM;
    const normalizedUrl = normalizeStoreUrl(credentials.storeUrl) ?? credentials.storeUrl.trim();
    return `${platform}::${normalizedUrl}::${credentials.consumerKey.trim()}`;
};

const readSavedStores = (): SavedStore[] => {
    const sqliteStores = sqliteWorkspace.isReady() ? sqliteWorkspace.getSavedStores() : [];
    if (sqliteStores.length > 0) return sqliteStores;
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(SAVED_STORES_KEY);
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            if (sqliteWorkspace.isReady()) {
                for (const s of parsed as SavedStore[]) {
                    sqliteWorkspace.upsertSavedStore(s);
                }
            }
            return parsed as SavedStore[];
        }
        return [];
    } catch {
        window.localStorage.removeItem(SAVED_STORES_KEY);
        return [];
    }
};

const persistSavedStores = (stores: SavedStore[]): void => {
    if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(SAVED_STORES_KEY, JSON.stringify(stores));
    }
};

const upsertSavedStore = (existing: SavedStore[], credentials: AuthCredentials): { stores: SavedStore[]; activeId: string } => {
    const platform = credentials.platform ?? DEFAULT_PLATFORM;
    const storeUrl = normalizeStoreUrl(credentials.storeUrl) ?? credentials.storeUrl.trim();
    const consumerKey = credentials.consumerKey.trim();
    const consumerSecret = credentials.consumerSecret.trim();
    const id = buildStoreId({ platform, storeUrl, consumerKey });

    const nextEntry: SavedStore = {
        id,
        platform,
        storeUrl,
        consumerKey,
        consumerSecret,
        label: credentials.label?.trim() || undefined,
        lastUsedAt: new Date().toISOString(),
    };

    const filtered = existing.filter((s) => s.id !== id);
    const stores = [nextEntry, ...filtered];
    persistSavedStores(stores);
    if (sqliteWorkspace.isReady()) {
        sqliteWorkspace.upsertSavedStore(nextEntry);
    }
    return { stores, activeId: id };
};

const computeInitialState = (): { savedStores: SavedStore[]; auth: AuthState; persistPlayground?: boolean; migrateLegacy?: AuthCredentials } => {
    const initialSaved = readSavedStores();
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    if (params?.get('playground') === '1') {
        return {
            savedStores: initialSaved,
            auth: {
                ...PLAYGROUND_CREDENTIALS,
                platform: 'playground',
                isAuthenticated: true,
                activeStoreId: null,
            },
            persistPlayground: true,
        };
    }

    const stored =
        typeof window !== 'undefined'
            ? (localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY))
            : null;
    if (stored) {
        try {
            const parsed: AuthCredentials = JSON.parse(stored);
            const platform = parsed.platform ?? DEFAULT_PLATFORM;
            const normalized: AuthCredentials = { ...parsed, platform };

            let nextStores = initialSaved;
            let activeStoreId: string | null = null;
            if (platform !== 'playground' && normalized.storeUrl && normalized.consumerKey) {
                const upserted = upsertSavedStore(initialSaved, normalized);
                nextStores = upserted.stores;
                activeStoreId = upserted.activeId;
            }

            return {
                savedStores: nextStores,
                auth: {
                    ...normalized,
                    platform,
                    isAuthenticated: true,
                    activeStoreId,
                },
                migrateLegacy: !localStorage.getItem(STORAGE_KEY) ? normalized : undefined,
            };
        } catch (e) {
            console.error('Failed to parse stored auth', e);
            localStorage.removeItem(STORAGE_KEY);
            localStorage.removeItem(LEGACY_STORAGE_KEY);
        }
    }

    return {
        savedStores: initialSaved,
        auth: {
            platform: DEFAULT_PLATFORM,
            storeUrl: '',
            consumerKey: '',
            consumerSecret: '',
            isAuthenticated: false,
            activeStoreId: null,
        },
    };
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [initialSnapshot] = useState(() => computeInitialState());
    const [savedStores, setSavedStores] = useState<SavedStore[]>(initialSnapshot.savedStores);
    const [auth, setAuth] = useState<AuthState>(initialSnapshot.auth);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (initialSnapshot.persistPlayground) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(PLAYGROUND_CREDENTIALS));
        } else if (initialSnapshot.migrateLegacy) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(initialSnapshot.migrateLegacy));
            localStorage.removeItem(LEGACY_STORAGE_KEY);
        }

        const unsubscribe = sqliteWorkspace.subscribe(() => {
            if (!sqliteWorkspace.isReady()) return;
            const dbStores = sqliteWorkspace.getSavedStores();
            if (dbStores.length > 0) {
                setSavedStores(dbStores);
                persistSavedStores(dbStores);
            }
        });
        return unsubscribe;
    }, [initialSnapshot]);

    const login = async (credentials: AuthCredentials): Promise<boolean> => {
        setIsLoading(true);
        const platform = credentials.platform ?? DEFAULT_PLATFORM;
        const normalizedUrl =
            platform === 'playground'
                ? credentials.storeUrl
                : (normalizeStoreUrl(credentials.storeUrl) ?? credentials.storeUrl.trim());
        const normalizedCreds: AuthCredentials = {
            ...credentials,
            platform,
            storeUrl: normalizedUrl,
            consumerKey: credentials.consumerKey.trim(),
            consumerSecret: credentials.consumerSecret.trim(),
        };

        try {
            const adapter = getPlatformAdapter(platform);
            const isValid = await adapter.checkConnection(normalizedCreds);
            if (isValid) {
                let activeStoreId: string | null = null;
                if (platform !== 'playground') {
                    const upserted = upsertSavedStore(savedStores, normalizedCreds);
                    setSavedStores(upserted.stores);
                    activeStoreId = upserted.activeId;
                }

                setAuth({
                    ...normalizedCreds,
                    platform,
                    isAuthenticated: true,
                    activeStoreId,
                });
                localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedCreds));
            }
            return isValid;
        } finally {
            setIsLoading(false);
        }
    };

    const switchStore = async (storeId: string): Promise<boolean> => {
        const target = savedStores.find((s) => s.id === storeId);
        if (!target) return false;
        return login({
            platform: target.platform,
            storeUrl: target.storeUrl,
            consumerKey: target.consumerKey,
            consumerSecret: target.consumerSecret,
            label: target.label,
        });
    };

    const removeSavedStore = (storeId: string) => {
        const nextStores = savedStores.filter((s) => s.id !== storeId);
        setSavedStores(nextStores);
        persistSavedStores(nextStores);
        if (sqliteWorkspace.isReady()) {
            sqliteWorkspace.removeSavedStore(storeId);
        }
        if (auth.activeStoreId === storeId) {
            setAuth((prev) => ({ ...prev, activeStoreId: null }));
        }
    };

    const enterPlayground = async (): Promise<boolean> => {
        return login(PLAYGROUND_CREDENTIALS);
    };

    const logout = () => {
        setAuth({
            platform: DEFAULT_PLATFORM,
            storeUrl: '',
            consumerKey: '',
            consumerSecret: '',
            isAuthenticated: false,
            activeStoreId: null,
        });
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
    };

    return (
        <AuthContext.Provider
            value={{
                ...auth,
                savedStores,
                login,
                switchStore,
                removeSavedStore,
                enterPlayground,
                logout,
                isLoading,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
