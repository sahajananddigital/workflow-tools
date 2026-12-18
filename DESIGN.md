# Design System (`DESIGN.md`)

A shared visual and UX specification combining **Google UX simplicity (focused single-task flows, progressive disclosure, above-the-fold clarity)** and the clean surface aesthetic of [`sahajananddigital/printing-tools`](https://github.com/sahajananddigital/printing-tools) using **native WordPress UI (`@wordpress/components`)** and **WordPress Design System (`--wpds-*` / `--wp-admin-theme-color`)** tokens.

All tools and AI agents working in this workspace **must** follow this document when creating or updating UI.

---

## 1. Google-Standard UX Principles

1. **One primary focus per screen**: Avoid competing multi-card walls or split attention. Onboarding and setup use a single centered WordPress `Card` (`max-width: 640px`) with a clear horizontal stepper (`1. Store URL` -> `2. API Credentials` -> `3. License & Connect`).
2. **Zero dead-end disabled states**: Never block Step 1 behind a separate card's action. Let the user start immediately with their Store URL, show a direct REST API creation link in Step 2, and handle FOSSBilling license activation or Trial launch cleanly in Step 3 (skipped automatically if already licensed).
3. **Above-the-fold ergonomics**: Keep the compact platform selector (`WooCommerce` active, others marked `Coming Soon`) inline inside the focused setup header so the primary task stays above the fold on desktop and mobile.
4. **Native WordPress controls everywhere**: Do not hand-roll raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<input type="checkbox">`, or custom modal overlays where `@wordpress/components` provides a native component.

---

## 2. Design Tokens

```css
:root {
  /* WordPress UI Theme Override (clean Google/printing-tools blue) */
  --wp-admin-theme-color: #2563eb;
  --wp-admin-theme-color--rgb: 37, 99, 235;
  --wp-admin-theme-color-darker-10: #1d4ed8;
  --wp-admin-theme-color-darker-20: #1e40af;

  /* WordPress Design System (--wpds-*) Surface & Text Tokens */
  --wpds-color-bg-surface-neutral: #f9fafb;
  --wpds-color-bg-surface-elevated: #ffffff;
  --wpds-color-bg-surface-subtle: #f8fafc;
  --wpds-color-bg-interactive-brand: #2563eb;
  --wpds-color-bg-interactive-brand-hover: #1d4ed8;
  --wpds-color-bg-interactive-brand-soft: #eff6ff;

  --wpds-color-fg-primary: #111827;
  --wpds-color-fg-secondary: #4b5563;
  --wpds-color-fg-muted: #6b7280;

  --wpds-color-border-subtle: #e5e7eb;
  --wpds-color-border-hover: #93c5fd;
  --wpds-color-border-focus: #2563eb;

  --radius-card: 12px;
  --radius-control: 8px;
  --radius-pill: 9999px;
  --shadow-sm: 0 1px 2px 0 rgba(17, 24, 39, 0.05);
  --shadow-md: 0 4px 12px -2px rgba(17, 24, 39, 0.08), 0 2px 4px -2px rgba(17, 24, 39, 0.04);
}
```

---

## 3. Native `@wordpress/components` Inventory

Import `@wordpress/components/build-style/style.css` once in `src/main.tsx`, then apply `--wp-admin-theme-color` and `--wpds-*` overrides in `src/index.css`.

| UI Need | Native WordPress Component | Notes |
| :--- | :--- | :--- |
| Actions & Icon Buttons | `Button` | `variant="primary" \| "secondary" \| "tertiary"`, `isDestructive`, `isBusy`, `icon`, `label`. |
| Cards & Sections | `Card`, `CardHeader`, `CardBody`, `CardDivider`, `CardFooter` | Use for onboarding container, dashboard spreadsheet wrapper, and platform overview items. |
| Inputs & Textareas | `TextControl`, `TextareaControl` | Always pass `label`, `__next40pxDefaultSize` (on `TextControl`), and `__nextHasNoMarginBottom`. |
| Dropdowns | `SelectControl` | Use `__next40pxDefaultSize` and `__nextHasNoMarginBottom`. |
| Checkboxes | `CheckboxControl` | Use `__nextHasNoMarginBottom` in table rows and headers. |
| Tabs | `TabPanel` | Use in multi-tab modals (e.g., Media Library / Upload Files). |
| Alerts & Inline Helpers | `Notice` | `status="info" \| "success" \| "warning" \| "error"`, `isDismissible={false}`. |
| External Links | `ExternalLink` | Use for REST API key creation, FOSSBilling checkout, and documentation links. |
| Loading States | `Spinner` | Use for app bootstrap, table loading, and media gallery loading. |
| Dialogs | `Modal` (via `src/components/Modal.tsx`) | Native accessible WordPress dialog. |

---

## 4. Verification Protocol (Required)

1. **`agent-browser` CLI**:
   - Verify desktop (`1280x800`) and mobile (`390x844`) layouts, zero horizontal overflow, zero console errors, and the full interactive 3-step onboarding flow (`Store URL` -> `API Credentials + REST API link` -> `License / Free Trial`).
2. **WordPress Design / Studio MCP**:
   - Run `take_screenshot` (`viewport: "all"`) and `inspect_design` on `.app-header`, `.onboarding-card`, `.components-button.is-primary`, `.components-text-control__input`, and `.components-notice`.
3. **Tests & Build**:
   - Keep `vitest`, `tsc -b && vite build`, `vitepress build docs`, and `eslint` green on all edited files.
