import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getPlatformAdapter } from '../services/platforms/registry';
import type { BatchUpdatePayload } from '../services/platforms/types';
import { useAuth } from '../features/auth/AuthContext';
import { sqliteWorkspace } from '../db/sqliteWorkspace';

export const useBulkUpdateProducts = () => {
    const auth = useAuth();
    const queryClient = useQueryClient();
    const storeKey = auth.activeStoreId || `${auth.platform}::${auth.storeUrl}`;

    return useMutation({
        mutationFn: async (payload: BatchUpdatePayload) => {
            const result = await getPlatformAdapter(auth.platform).batchUpdateProducts(auth, payload);
            if (sqliteWorkspace.isReady() && payload.update?.length) {
                for (const item of payload.update) {
                    const { id, ...fields } = item;
                    for (const [field, value] of Object.entries(fields)) {
                        sqliteWorkspace.logProductEdit(
                            storeKey,
                            id,
                            field,
                            '',
                            typeof value === 'string' || typeof value === 'number' ? String(value) : JSON.stringify(value),
                        );
                    }
                }
            }
            return result;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
    });
};
