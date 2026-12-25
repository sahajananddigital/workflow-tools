# Workflow Tools

Unified open-source business & productivity suite by [Sahajanand Digital](https://sahajananddigital.in), built on Astro + React + `@wordpress/components` with a shared client-side SQLite (`sql.js` WebAssembly) workspace, published to [https://opensource.sahajananddigital.in/workflow-tools/](https://opensource.sahajananddigital.in/workflow-tools/).

## Included Modules (Unified SQLite Workspace)

- **Home Overview** (`/`) — Unified suite dashboard displaying live SQLite counts across all tools, `.sqlite` file controls (`Open .sqlite`, `New`, `Export`), and quick module launchers.
- **Bulk Product Updater** (`/?module=bulk-product-updater` or `/?playground=1`) — Spreadsheet editor for WooCommerce & live playground stores with SQLite store profiles, cached product snapshots, inline/batch edit audit logging, and `/docs/`.
- **HR & Payroll** (`/?module=hr`) — Employee directory, CSV import, monthly PDF payslips & payroll history, templated offer letters, and company branding/email settings in SQLite.
- **Cost Estimator** (`/?module=estimator`) — Project cost breakdown by phase, hourly rate, risk volatility buffer, 18% GST toggle, plus JSON import/export backed by SQLite.
- **Bulk SMS** (`/?module=sms`) — HTTP SMS gateway configuration, variable placeholder templates, spreadsheet recipient upload, and SQLite dispatch tracking.
- **WhatsApp Bulk Sender** (`/?module=whatsapp`) — OpenWA (`@open-wa/wa-automate`) Easy API (`/sendText`, `/sendImage`) & Multi-Session REST client with `X-API-Key` auth, `@c.us` normalization, Spintax templates, and SQLite contact persistence.
- **Invitation Maker** (`/?module=invitation`) — Live HTML5 Canvas invitation card generator with selectable occasion plans, custom backgrounds, and PNG/JPG export.

Legacy subfolder URLs (`/bulk-product-updater/`, `/hr-management-static-website/`, `/project-cost-estimator/`, `/send-bulk-sms/`, `/send-bulk-whatsapp/`, `/invitation/`) redirect directly to their corresponding module inside the unified workspace.

> **Note**: Print tools (`CSV to Sticker Labels` and `ID Card & Poster Studio`) live in the sibling [`printing-tools`](https://github.com/sahajananddigital/printing-tools) repository.

## Local Development

```bash
npm install
npm run dev
npm test -- --run
npm run lint
ASTRO_TELEMETRY_DISABLED=1 npm run build
```
