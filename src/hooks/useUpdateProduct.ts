import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getPlatformAdapter } from '../services/platforms/registry';
import { useAuth } from '../features/auth/AuthContext';
import { sqliteWorkspace } from '../db/sqliteWorkspace';
import type { Product } from '../types/product';

export const useUpdateProduct = () => {
    const auth = useAuth();
    const queryClient = useQueryClient();
    const storeKey = auth.activeStoreId || `${auth.platform}::${auth.storeUrl}`;

    return useMutation({
        mutationFn: async (payload: Partial<Product> & { id: number }) => {
            const { id, ...data } = payload;
            const updated = await getPlatformAdapter(auth.platform).updateProduct(auth, id, data);
            if (sqliteWorkspace.isReady()) {
                sqliteWorkspace.cacheProducts(storeKey, [updated]);
                for (const [field, value] of Object.entries(data)) {
                    sqliteWorkspace.logProductEdit(
                        storeKey,
                        id,
                        field,
                        '',
                        typeof value === 'string' || typeof value === 'number' ? String(value) : JSON.stringify(value),
                    );
                }
            }
            return updated;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
        },
    });
};
