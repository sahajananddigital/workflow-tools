import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getPlatformAdapter } from '../services/platforms/registry';
import type { BatchUpdatePayload } from '../services/platforms/types';
import { useAuth } from '../features/auth/AuthContext';

export const useBulkUpdateProducts = () => {
    const auth = useAuth();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (payload: BatchUpdatePayload) => {
            return getPlatformAdapter(auth.platform).batchUpdateProducts(auth, payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
    });
};
