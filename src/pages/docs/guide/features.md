---
layout: ../../../layouts/DocsLayout.astro
title: SQLite & Modules — Workflow Tools
description: Explore all six unified tools and their shared SQLite database schema.
---

# SQLite Workspace & Modules

## Shared SQLite Database Schema

Every module reads and writes tables inside the same portable SQLite file (`sql.js` WebAssembly):

| Module | Tables Used | Stored Data |
| :--- | :--- | :--- |
| **Bulk Product Updater** | `bpu_stores`, `bpu_products_cache`, `bpu_edit_log`, `settings` | Saved store credentials, cached product payloads, field edit history, and license state |
| **HR & Payroll** | `employees`, `payroll_history`, `settings` | Staff records, CSV imports, monthly salary slip snapshots, and company branding/templates |
| **Project Cost Estimator** | `projects`, `features` | Client quotes, hourly rates, volatility buffers, GST flags, and phase deliverables |
| **Bulk SMS** | `sms_recipients`, `settings` | Uploaded recipient spreadsheets, dispatch status/logs, gateway URL/username, and template body |
| **WhatsApp (OpenWA)** | `wa_contacts`, `settings` | Contacts (`name`, `phone`, custom attributes) and OpenWA server/campaign configuration |
| **Invitation Maker** | `settings` | Last selected occasion plan, typography colors, and card copy draft |

---

## Module Highlights

### 1. Bulk Product Updater

* Inline editing for titles, SKUs, regular/sale prices, and stock quantities with variation expansion.
* Rich text description modal (`react-quill-new`), WordPress media modal, and custom `meta_data` editor.
* Multi-store key switcher and live offline **Playground** mock store.

### 2. HR & Payroll Studio

* Add, edit, search, and bulk-import staff rosters from `.csv`.
* Generate downloadable PDF payslips and offer letters using `jspdf` and saved company settings.

### 3. Project Cost Estimator

* Organize features across **Discovery**, **Design**, **Development**, **QA**, and **DevOps** phases with risk multipliers and 18% GST toggle.
* Import and export portable `.json` project files alongside SQLite storage.

### 4. Bulk SMS Dispatcher

* Configure HTTP SMS gateway parameters, preview `{#column#}` variable interpolation against `.xlsx`/`.csv` sheets, and monitor batch delivery status.

### 5. WhatsApp Bulk Sender (OpenWA API)

* Uses the official `@open-wa/wa-automate` REST API specification — see the [OpenWA API Spec](../openwa-api/) guide for full endpoint and header details.

### 6. Invitation Card Maker

* Choose occasion plans (**Conference**, **Celebration**, **Cultural Gathering**, **Minimalist**), upload custom artwork, and export PNG or JPG graphics on HTML5 Canvas.
