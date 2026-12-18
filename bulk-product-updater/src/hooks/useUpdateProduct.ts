import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getPlatformAdapter } from '../services/platforms/registry';
import { useAuth } from '../features/auth/AuthContext';
import type { Product } from '../types/product';

export const useUpdateProduct = () => {
    const auth = useAuth();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (payload: Partial<Product> & { id: number }) => {
            const { id, ...data } = payload;
            return getPlatformAdapter(auth.platform).updateProduct(auth, id, data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
    });
};
