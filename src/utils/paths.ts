export const getBaseUrl = (): string => {
    const raw = import.meta.env.BASE_URL || '/';
    return raw.endsWith('/') ? raw : `${raw}/`;
};

export const getDocsUrl = (): string => `${getBaseUrl()}docs/`;
export const getHomeUrl = (): string => getBaseUrl();
