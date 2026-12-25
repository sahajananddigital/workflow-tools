import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../features/auth/AuthContext';
import { getPlatformAdapter } from '../services/platforms/registry';
import type { Product } from '../types/product';

export const useCreateProduct = () => {
    const { platform, storeUrl, consumerKey, consumerSecret, isAuthenticated } = useAuth();
    const queryClient = useQueryClient();

    const credentials = isAuthenticated ? { platform, storeUrl, consumerKey, consumerSecret } : null;

    return useMutation({
        mutationFn: (data: Partial<Product>) => {
            if (!credentials) throw new Error('Not authenticated');
            return getPlatformAdapter(platform).createProduct(credentials, data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
    });
};
