export const APP_NAME = 'Bulk Product Updater';
export const APP_VERSION = '1.0.0';

export const FOSSBILLING_BASE_URL = 'https://server.sahajananddigital.in';
export const FOSSBILLING_ORDER_URL = 'https://server.sahajananddigital.in/order?product=10';

const REMOTE_LICENSE_CHECK_URL = `${FOSSBILLING_BASE_URL}/api/guest/servicelicense/check`;

export const getLicenseCheckUrl = (): string => {
    const override = import.meta.env.PUBLIC_FOSSBILLING_LICENSE_CHECK_URL;
    if (override) return override;
    if (import.meta.env.DEV) return '/fossbilling-api/api/guest/servicelicense/check';
    return REMOTE_LICENSE_CHECK_URL;
};

export const FOSSBILLING_LICENSE_CHECK_URL = REMOTE_LICENSE_CHECK_URL;
