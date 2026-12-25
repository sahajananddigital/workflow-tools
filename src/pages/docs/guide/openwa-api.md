---
layout: ../../../layouts/DocsLayout.astro
title: OpenWA API Specification — WhatsApp Bulk Sender
description: Configure and dispatch broadcasts with @open-wa/wa-automate Easy API or Multi-Session REST endpoints.
---

# OpenWA API Specification

The **WhatsApp Bulk Sender** module dispatches messages directly to your **OpenWA** (`@open-wa/wa-automate`) REST API server — no fragile browser-DOM scraping required.

---

## Starting Your OpenWA Server

Run OpenWA locally (with CORS enabled so the browser app can call it directly):

```bash
npx @open-wa/wa-automate -p 8002 --cors --api-key owa_k1_your_secret_key
```

Or connect to any hosted OpenWA server / session gateway URL.

---

## Supported OpenWA Endpoints

### Option 1 — OpenWA Easy API (`easy-api`, Default)

Uses `@open-wa/wa-automate` dynamic REST RPC endpoints with an `args` payload wrapper.

#### Send Text (`POST /sendText`)

```http
POST http://localhost:8002/sendText
Content-Type: application/json
X-API-Key: owa_k1_your_secret_key
```

```json
{
  "args": {
    "to": "919876543210@c.us",
    "content": "Hello Aarav, welcome!"
  }
}
```

#### Send Image with Caption (`POST /sendImage`)

When an optional `.png` or `.jpeg` image is attached in **Campaign Editor**, the sender encodes it as a Data URL and calls `/sendImage`:

```http
POST http://localhost:8002/sendImage
Content-Type: application/json
X-API-Key: owa_k1_your_secret_key
```

```json
{
  "args": {
    "to": "919876543210@c.us",
    "file": "data:image/png;base64,...",
    "filename": "offer.png",
    "caption": "Hello Aarav, check out our latest catalog!"
  }
}
```

#### Health Check (`POST /getHostNumber`)

Clicking **Test OpenWA Server** calls `POST /getHostNumber` with `{ "args": {} }` to verify connectivity and display the active WhatsApp host number.

---

### Option 2 — OpenWA Multi-Session REST API (`session-v2`)

Switch **OpenWA API Specification** to **Multi-Session** and set your `Session ID` when routing through session-scoped gateways.

* **Send Text**: `POST /api/sessions/{sessionId}/messages/send-text`
  ```json
  {
    "chatId": "919876543210@c.us",
    "text": "Hello Aarav!"
  }
  ```
* **Send Image**: `POST /api/sessions/{sessionId}/messages/send-image`
  ```json
  {
    "chatId": "919876543210@c.us",
    "url": "data:image/png;base64,...",
    "filename": "offer.png",
    "caption": "Check this out!"
  }
  ```
* **Session Health Check**: `GET /api/sessions/{sessionId}`

---

## Chat ID Normalization & Anti-Ban Safeguards

* **Chat ID Formatting**: 10-digit numbers are prefixed with your configured **Default Country Code** (e.g., `91`) and formatted as `<digits>@c.us`. Existing `@c.us` and group `@g.us` IDs are passed through untouched.
* **Spintax & Placeholders**: Combine `{name}`, `{phone}`, or custom CSV column variables with `{Hi|Hello|Hey}` Spintax variations.
* **Rate Limiting**: Configure randomized **Min Delay** and **Max Delay** seconds between consecutive messages plus optional unique random IDs.
