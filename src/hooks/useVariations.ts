import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../features/auth/AuthContext';
import { getPlatformAdapter } from '../services/platforms/registry';
import type { BatchUpdateVariationsPayload } from '../services/platforms/types';
import type { ProductVariation } from '../types/product';

export const useProductVariations = (productId: number, enabled = true) => {
    const auth = useAuth();

    return useQuery({
        queryKey: ['variations', auth.platform, auth.storeUrl, auth.consumerKey, productId],
        queryFn: () => getPlatformAdapter(auth.platform).getProductVariations(auth, productId),
        enabled: auth.isAuthenticated && enabled && productId > 0,
        staleTime: 1000 * 60 * 5,
    });
};

export const useCreateVariation = (productId: number) => {
    const auth = useAuth();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (data: Partial<ProductVariation>) =>
            getPlatformAdapter(auth.platform).createProductVariation(auth, productId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['variations', auth.platform, auth.storeUrl, auth.consumerKey, productId] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
    });
};

export const useUpdateVariation = (productId: number) => {
    const auth = useAuth();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ variationId, ...data }: Partial<ProductVariation> & { variationId: number }) =>
            getPlatformAdapter(auth.platform).updateProductVariation(auth, productId, variationId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['variations', auth.platform, auth.storeUrl, auth.consumerKey, productId] });
        },
    });
};

export const useBatchUpdateVariations = (productId: number) => {
    const auth = useAuth();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: BatchUpdateVariationsPayload) =>
            getPlatformAdapter(auth.platform).batchUpdateProductVariations(auth, productId, payload),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['variations', auth.platform, auth.storeUrl, auth.consumerKey, productId] });
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
    });
};
