# PHP CORS Middleware (`license-check.php`)

This standalone PHP script acts as a CORS-enabled middleware endpoint between the static **Bulk Product Updater** frontend (GitHub Pages / localhost) and FOSSBilling (`/api/guest/servicelicense/check`).

## What It Does

- Handles `OPTIONS` preflight (`204`) and enforces an origin allowlist (`https://sahajananddigital.github.io`, `https://sahajananddigital.in`, and `localhost` / `127.0.0.1`).
- Accepts `POST` JSON (or form-encoded) payloads containing `license`, `host`, `version`, `ip`, and `path`.
- Fills default `ip` and `path` values if omitted so FOSSBilling's `servicelicense/check` does not fail with `code: 9999`.
- Forwards strictly to `https://server.sahajananddigital.in/api/guest/servicelicense/check` (no open-relay SSRF) and returns FOSSBilling's `{ result, error }` JSON.

## Deployment

1. Upload `license-check.php` to your web server (for example `https://server.sahajananddigital.in/license-check.php`).
2. Configure the frontend build environment variable:
   ```bash
   PUBLIC_FOSSBILLING_LICENSE_CHECK_URL=https://server.sahajananddigital.in/license-check.php npm run build
   ```
   Or set `PUBLIC_FOSSBILLING_LICENSE_CHECK_URL` as a GitHub Actions Repository Variable (`vars.PUBLIC_FOSSBILLING_LICENSE_CHECK_URL`) in `.github/workflows/deploy-bulk-product-updater.yml`.
