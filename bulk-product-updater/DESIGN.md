# Bulk Product Updater — Design System

This project follows [`../DESIGN.md`](../DESIGN.md):

- **Framework & Shell**: Built with **Astro** (`BaseLayout.astro`, `DocsLayout.astro`) mounting the interactive React app via `src/components/AppIsland.tsx` (`client:only="react"`).
- **UX Standard**: Google-style single focused workflow (`max-width: 660px` centered WordPress `Card` with 3-step progressive disclosure: `1. Store URL` -> `2. API Credentials` -> `3. License & Connect`) so the main task sits cleanly above the fold with zero dead-end states.
- **UI Components**: 100% native `@wordpress/components` (`Button`, `Card`, `CardHeader`, `CardBody`, `CardDivider`, `CardFooter`, `CheckboxControl`, `ExternalLink`, `Modal`, `Notice`, `SelectControl`, `Spinner`, `TabPanel`, `TextControl`, `TextareaControl`) with `@wordpress/components/build-style/style.css` imported in `src/components/AppIsland.tsx`.
- **Aesthetic & Tokens**: Clean `#f9fafb` canvas, `#ffffff` elevated surfaces, `1px solid #e5e7eb` hairlines, and `--wp-admin-theme-color: #2563eb` (matching `sahajananddigital/printing-tools`).
- **Verification**: Always verify rendered app and `/docs/` pages with `agent-browser` and WordPress Studio MCP (`take_screenshot`, `inspect_design`).
