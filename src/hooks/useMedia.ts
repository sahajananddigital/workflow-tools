import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../features/auth/AuthContext';
import { getPlatformAdapter } from '../services/platforms/registry';

export const useMedia = (page: number, search: string) => {
    const { platform, storeUrl, consumerKey, consumerSecret, isAuthenticated } = useAuth();

    const credentials = isAuthenticated ? { platform, storeUrl, consumerKey, consumerSecret } : null;

    return useQuery({
        queryKey: ['media', platform, storeUrl, consumerKey, page, search],
        queryFn: () => {
            const adapter = getPlatformAdapter(platform);
            if (!adapter.getMedia) {
                throw new Error('Media library is not supported for this platform.');
            }
            return adapter.getMedia(credentials!, page, 20, search);
        },
        enabled: !!credentials,
        placeholderData: (previousData) => previousData,
    });
};

export const useUploadMedia = () => {
    const { platform, storeUrl, consumerKey, consumerSecret, isAuthenticated } = useAuth();
    const queryClient = useQueryClient();

    const credentials = isAuthenticated ? { platform, storeUrl, consumerKey, consumerSecret } : null;

    return useMutation({
        mutationFn: (file: File) => {
            const adapter = getPlatformAdapter(platform);
            if (!adapter.uploadMedia) {
                throw new Error('Media upload is not supported for this platform.');
            }
            return adapter.uploadMedia(credentials!, file);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['media'] });
        },
    });
};
