import type { PlatformId } from './platform';

export interface AuthCredentials {
    platform?: PlatformId;
    storeUrl: string;
    consumerKey: string;
    consumerSecret: string;
    label?: string;
}

export interface SavedStore {
    id: string;
    platform: PlatformId;
    storeUrl: string;
    consumerKey: string;
    consumerSecret: string;
    label?: string;
    lastUsedAt: string;
}

export interface UserProfile {
    username: string;
}

export interface AuthState extends AuthCredentials {
    platform: PlatformId;
    isAuthenticated: boolean;
    activeStoreId: string | null;
    user?: UserProfile;
}
