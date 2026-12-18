import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

const site = process.env.ASTRO_SITE_URL || 'https://sahajananddigital.github.io';
const base = process.env.ASTRO_BASE_PATH || '/bulk-product-updater';

export default defineConfig({
    site,
    base,
    output: 'static',
    integrations: [react()],
});
