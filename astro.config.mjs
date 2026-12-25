import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

const site = process.env.ASTRO_SITE_URL || 'https://opensource.sahajananddigital.in';
const base = process.env.ASTRO_BASE_PATH || '/workflow-tools';

export default defineConfig({
    site,
    base,
    output: 'static',
    integrations: [react()],
    vite: {
        server: {
            proxy: {
                '/fossbilling-api': {
                    target: 'https://server.sahajananddigital.in',
                    changeOrigin: true,
                    rewrite: (path) => path.replace(/^\/fossbilling-api/, ''),
                },
                '/3rdparty': {
                    target: 'https://api.sms-gate.app',
                    changeOrigin: true,
                    secure: false,
                },
            },
        },
    },
});
