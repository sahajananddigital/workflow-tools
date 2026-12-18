# Agents & Verification Guide

When making UI or frontend changes in this repository:

1. Read [DESIGN.md](./DESIGN.md) (and project-level `DESIGN.md` if present) before editing styles or components.
2. Use `@wordpress/components` as the standard UI component library, styled with the WordPress theme & `--wpds-*` tokens documented in `DESIGN.md` (aligned with the `sahajananddigital/printing-tools` aesthetic).
3. After UI changes, verify the rendered app with:
   - `agent-browser` (desktop & mobile screenshots, interactive flow checks, zero console errors)
   - WordPress Design / Studio MCP tools (`inspect_design`, `take_screenshot`, and `wpds` tools when enabled)
4. Keep unit tests (`vitest`) and production builds (`npm run build`) green before finishing.
