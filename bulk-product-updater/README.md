# Bulk Product Updater

A modern, high-performance multi-platform Astro + React application for bulk editing e-commerce products from a single spreadsheet-like interface — starting with **WooCommerce**, with an extensible platform adapter architecture for **Shopify**, **Magento 2**, and **PrestaShop**. Licensing and subscription billing are handled via **FOSSBilling**.

## 🔗 Live Links

- **Billing & Licenses**: [Order / Manage via FOSSBilling](https://server.sahajananddigital.in/order?product=10)

## 🚀 Features

- **Astro + Native WordPress UI**: Astro static shell + React island powered by `@wordpress/components` and `--wpds-*` design tokens.
- **Built-in Documentation**: Integrated Astro docs under `/docs/` sharing the exact same design system and build output.
- **Multi-Platform Ready**: Unified spreadsheet UI backed by platform adapters (WooCommerce active now; Shopify, Magento 2, and PrestaShop on the roadmap).
- **FOSSBilling Licensing**: Built-in license key verification and subscription checkout via FOSSBilling (`https://server.sahajananddigital.in/order?product=10`), plus a Free Trial option.
- **Two-Step Store Onboarding**: Enter Store URL first, get a direct link to your store's REST API key creation page, and connect securely.
- **Bulk Editing**: Inline editing for Name, SKU, Regular Price, Sale Price, Stock, Rich Text Descriptions, Custom Meta Fields, and Bulk Actions.

## 🛠️ Tech Stack

- **Framework**: Astro, React 19, TypeScript
- **UI Library**: `@wordpress/components` (`Button`, `Card`, `TextControl`, `SelectControl`, `CheckboxControl`, `Notice`, `TabPanel`, `Modal`)
- **State & Data**: TanStack Query (React Query), TanStack Table
- **Editor**: React Quill New
- **HTTP**: Axios
- **Testing**: Vitest

## 🏃‍♂️ Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server (serves both the app and `/docs/`):
   ```bash
   npm run dev
   ```

3. Build for production (`dist/`):
   ```bash
   npm run build
   ```

## 🚢 GitHub Pages Deployment

The repository includes [.github/workflows/deploy-bulk-product-updater.yml](../.github/workflows/deploy-bulk-product-updater.yml), which tests, builds with Astro (`ASTRO_SITE_URL` / `ASTRO_BASE_PATH` from `actions/configure-pages`), and deploys `bulk-product-updater/dist` to GitHub Pages on pushes to `main`.
