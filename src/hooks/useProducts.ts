import { useQuery } from '@tanstack/react-query';
import { getPlatformAdapter } from '../services/platforms/registry';
import { useAuth } from '../features/auth/AuthContext';
import { sqliteWorkspace } from '../db/sqliteWorkspace';

interface UseProductsParams {
    page?: number;
    per_page?: number;
    search?: string;
    status?: string;
}

export const useProducts = ({ page = 1, per_page = 20, search = '', status = '' }: UseProductsParams) => {
    const auth = useAuth();
    const storeKey = auth.activeStoreId || `${auth.platform}::${auth.storeUrl}`;

    return useQuery({
        queryKey: ['products', auth.platform, auth.storeUrl, auth.consumerKey, page, per_page, search, status],
        queryFn: async () => {
            const adapter = getPlatformAdapter(auth.platform);
            const result = await adapter.getProducts(auth, { page, per_page, search, status });
            if (result.products?.length && !import.meta.env.VITEST) {
                await sqliteWorkspace.init();
                sqliteWorkspace.cacheProducts(storeKey, result.products);
            } else if (sqliteWorkspace.isReady() && result.products?.length) {
                sqliteWorkspace.cacheProducts(storeKey, result.products);
            }
            return result;
        },
        enabled: auth.isAuthenticated,
        staleTime: 1000 * 60 * 5,
    });
};
