---
layout: ../../../layouts/DocsLayout.astro
title: Getting Started — Workflow Tools
description: Launch the unified SQLite workspace, switch modules, and connect Bulk Product Updater or OpenWA.
---

# Getting Started

## Unified Workspace Overview

**Workflow Tools** runs as a single static Astro + React application built with `@wordpress/components`. Every module shares one local **SQLite (`sql.js` WebAssembly)** database:

* **Zero Setup Gate**: The app opens immediately at the **Home** overview using IndexedDB-persisted browser SQLite.
* **Portable `.sqlite` File**: Use **Open .sqlite**, **New**, **Save**, or **Export** in the top toolbar anytime to keep a single `.sqlite` database file on your machine across **Bulk Product Updater**, **HR & Payroll**, **Cost Estimator**, **Bulk SMS**, **WhatsApp (OpenWA)**, and **Invitation Maker**.

## Running Locally

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start Development Server**
   ```bash
   npm run dev
   ```

3. **Run Tests, Lint & Build**
   ```bash
   npm test -- --run
   npm run lint
   ASTRO_TELEMETRY_DISABLED=1 npm run build
   ```

---

## Connecting Bulk Product Updater

### Step 1 — Select Platform & Enter Store URL

Open the **Bulk Updater** tab (or click **Try Store Playground** from the Home page), select **WooCommerce**, enter your store URL (for example `https://your-store.com`), and click **Continue**.

![Step 1 — Enter Store URL](../../../assets/docs/step1-store-url.png)

### Step 2 — Generate & Paste REST API Credentials

Click **Create WooCommerce REST API Key** to open **WooCommerce -> Settings -> Advanced -> REST API -> Add key** on your site. Set permissions to **Read/Write**, generate the key, and paste your **Consumer Key** and **Consumer Secret**. Saved store profiles are persisted in SQLite (`bpu_stores`).

![Step 2 — REST API Credentials](../../../assets/docs/step2-api-credentials.png)

### Step 3 — Activate FOSSBilling License or Free Trial

Enter your FOSSBilling license key and click **Activate & Connect**, order a subscription at [https://server.sahajananddigital.in/order?product=10](https://server.sahajananddigital.in/order?product=10), or click **Try Free Trial**.

![Step 3 — FOSSBilling License and Trial](../../../assets/docs/step3-license.png)

### Connected Product Spreadsheet & SQLite Cache

Once connected, fetched catalog pages are cached in SQLite (`bpu_products_cache`) and inline/bulk edits are recorded to `bpu_edit_log` — inspectable anytime via **SQLite (N)** in the dashboard toolbar.

![Connected WooCommerce Product Spreadsheet](../../../assets/docs/dashboard-spreadsheet.png)
