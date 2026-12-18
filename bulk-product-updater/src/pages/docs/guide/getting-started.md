---
layout: ../../../layouts/DocsLayout.astro
title: Getting Started — Bulk Product Updater
description: Connect your WooCommerce store and activate your FOSSBilling license.
---

# Getting Started

## Introduction

**Bulk Product Updater** is an Astro + React application built to manage products across e-commerce platforms from a single spreadsheet-style workspace — starting with **WooCommerce**, with an extensible adapter architecture for **Shopify**, **Magento 2**, and **PrestaShop**. Licensing and billing are handled via **FOSSBilling**.

## Prerequisites

Before you begin, ensure you have:

* A **WooCommerce** store (version 3.5+) with REST API enabled (or a local **WordPress Studio** site for testing).
* A **FOSSBilling** license key from [Sahajanand Digital Billing](https://server.sahajananddigital.in/order?product=10) (or use Free Trial Mode to evaluate).
* **Node.js** (v18 or higher) if running locally.

## Installation

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Start the Local Server**
   ```bash
   npm run dev
   ```

## Activating Your License & Connecting a Store

### Step 1 — Select Platform & Enter Store URL

Select **WooCommerce** (or preview upcoming platforms), enter your store URL (for example `https://your-store.com` or your local WordPress Studio URL `http://localhost:8887`), and click **Continue**.

![Step 1 — Enter Store URL](../../../assets/docs/step1-store-url.png)

### Step 2 — Generate & Paste REST API Credentials

If you do not have API keys yet, click the **Create WooCommerce REST API Key** link in the blue helper notice. It opens your store's **WooCommerce -> Settings -> Advanced -> REST API -> Add key** screen directly. Set permissions to **Read/Write**, generate the key, and paste your **Consumer Key** and **Consumer Secret**.

![Step 2 — REST API Credentials](../../../assets/docs/step2-api-credentials.png)

### Step 3 — Activate FOSSBilling License or Free Trial

Enter your FOSSBilling license key and click **Activate & Connect**, order a license at [https://server.sahajananddigital.in/order?product=10](https://server.sahajananddigital.in/order?product=10), or click **Try Free Trial** to launch the bulk product editor right away.

![Step 3 — FOSSBilling License and Trial](../../../assets/docs/step3-license.png)

### Connected Product Spreadsheet

Once connected, your store catalog loads in an editable spreadsheet powered by native WordPress UI components:

![Connected WooCommerce Product Spreadsheet](../../../assets/docs/dashboard-spreadsheet.png)

> **Security Note**: Your store API credentials are stored locally in your browser's `localStorage` and are only used to communicate directly with your store API.
