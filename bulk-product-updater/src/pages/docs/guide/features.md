---
layout: ../../../layouts/DocsLayout.astro
title: Features & Usage — Bulk Product Updater
description: Explore multi-platform adapters, FOSSBilling licensing, inline editing, and bulk actions.
---

# Features & Usage

## Multi-Platform Support

Bulk Product Updater separates its spreadsheet UI from store-specific APIs via platform adapters:

* **WooCommerce**: Fully supported (inline editing, bulk actions, media library, rich text descriptions, and custom meta fields).
* **Shopify, Magento 2, PrestaShop**: Listed in the platform selector as **Coming Soon** while their adapters are rolled out.

## Licensing & Billing (FOSSBilling)

* Verify your license key directly against FOSSBilling (`/api/guest/servicelicense/check`).
* Purchase or manage your subscription anytime at [FOSSBilling Order Portal](https://server.sahajananddigital.in/order?product=10).
* Manage or switch your active license from the **License** / **Trial Plan** button in the dashboard header.

## Inline Spreadsheet Editing

![Bulk Product Updater Spreadsheet](../../../assets/docs/dashboard-spreadsheet.png)

Edit core product fields directly inside the spreadsheet table:

* **Name**: Click to edit the product title.
* **SKU**: Update Stock Keeping Units.
* **Price**: Edit Regular and Sale prices.
* **Stock**: Update stock quantity quickly.

Changes are **auto-saved** when you click outside the cell (on blur) or press `Enter`.

## Rich Text Editor

For **Short Description** and **Main Description**, click **Edit** in the *Content* column to switch between Visual editing and formatted HTML source editing.

## Bulk Actions

1. **Select** products using the checkboxes on the left.
2. Choose **Set Status** or **Set Stock Status** in the Bulk Toolbar.
3. Click **Apply**.

## Custom Meta Fields & Image Management

* Click the **Settings (Gear)** icon on a product row to manage custom meta key/value pairs.
* Click a product thumbnail to browse the Media Library or upload new images.
