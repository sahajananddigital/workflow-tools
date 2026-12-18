import { useQuery } from '@tanstack/react-query';
import { getPlatformAdapter } from '../services/platforms/registry';
import { useAuth } from '../features/auth/AuthContext';

interface UseProductsParams {
    page?: number;
    per_page?: number;
    search?: string;
    status?: string;
}

export const useProducts = ({ page = 1, per_page = 20, search = '', status = '' }: UseProductsParams) => {
    const auth = useAuth();

    return useQuery({
        queryKey: ['products', auth.platform, auth.storeUrl, auth.consumerKey, page, per_page, search, status],
        queryFn: async () => {
            const adapter = getPlatformAdapter(auth.platform);
            return adapter.getProducts(auth, { page, per_page, search, status });
        },
        enabled: auth.isAuthenticated,
        staleTime: 1000 * 60 * 5,
    });
};
