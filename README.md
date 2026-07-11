# @qeet-notify/node

[![npm](https://img.shields.io/badge/npm-%40qeet--notify%2Fnode-CB3837?logo=npm)](https://www.npmjs.com/package/@qeet-notify/node)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

The official server-side Node.js/TypeScript SDK for [Qeet Notify](https://qeet.in) — the multi-channel transactional notification platform (email, SMS, WhatsApp, in-app, push, webhooks). One client, typed methods across events, subscribers, templates, workflows, providers, India DLT/DND compliance, suppression, the dead-letter queue, analytics, and audit logs — with idempotency-aware event sending, automatic retries, auto-pagination, and outbound-webhook signature verification built in, on zero third-party runtime dependencies.

```ts
import { QeetNotify } from "@qeet-notify/node";

const client = new QeetNotify({ apiKey: process.env.QEETNOTIFY_API_KEY! });

await client.events.trigger({
  event: "user.welcome",
  subscriber_id: "usr_123",
  payload: { name: "Sai" },
});
```

New to notification infrastructure? Read [Concepts](#concepts) first.

---

## Table of contents

- [Concepts](#concepts)
- [Requirements](#requirements)
- [Installation](#installation)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Resource reference](#resource-reference)
- [Core concepts, in code](#core-concepts-in-code)
  - [Triggering events + idempotency](#triggering-events--idempotency)
  - [Pagination](#pagination)
  - [Webhooks](#webhooks)
  - [India compliance (DLT / DND)](#india-compliance-dlt--dnd)
  - [Error handling](#error-handling)
  - [Observability](#observability)
- [Architecture](#architecture)
- [Testing your integration](#testing-your-integration)
- [Examples](#examples)
- [Versioning and compatibility](#versioning-and-compatibility)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

## Concepts

| Term                      | What it means here                                                                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **API key** (`qn_live_…`) | A long-lived secret your _backend_ uses to call the management API. Sent in the `X-Qeet-Api-Key` header. Never ships to a browser. Scoped `full` / `read` / `send`.                         |
| **Event**                 | A named trigger (`user.welcome`, `order.shipped`) you fire for a subscriber. Qeet Notify matches it to workflows and fans out to channels — the core send path, `events.trigger`.           |
| **Subscriber**            | A recipient. Identified by your own `external_id`; PII (email/phone) is encrypted at rest and never returned by the standard read endpoints.                                                |
| **Template / Workflow**   | A per-channel Handlebars message body; and an event-triggered DAG that decides what gets sent.                                                                                              |
| **Idempotency key**       | A per-request token that lets the backend de-duplicate a retried `trigger` for 24h, so a network retry never double-sends. The SDK sets one for you.                                        |
| **DLT / NDNC**            | India-specific compliance: every outbound SMS body must match a registered **DLT** template regex, and numbers on the national **DND** (NDNC) list must be scrubbed from promotional sends. |
| **Webhook**               | Qeet Notify calling _your_ server when a delivery event happens. You must verify the signature before trusting it — see [Webhooks](#webhooks).                                              |

## Requirements

- **Node.js ≥ 18.17** (uses the global `fetch` and `node:crypto`).
- A Qeet Notify account and a server-side API key (`qn_live_…`).

## Installation

```bash
npm install @qeet-notify/node
# or: pnpm add @qeet-notify/node — or: yarn add @qeet-notify/node
```

The package ships ESM and CommonJS builds with full TypeScript types.

## Quick start

```ts
import { QeetNotify } from "@qeet-notify/node";

// One client, backed by your secret API key. Reuse it for the lifetime of your
// process — it's safe for concurrent use.
const client = new QeetNotify({ apiKey: process.env.QEETNOTIFY_API_KEY! });

const res = await client.events.trigger({
  event: "user.welcome",
  subscriber_id: "usr_123",
  payload: { name: "Ada" },
});
console.log(res.status); // "accepted"
```

> [!WARNING]
> **Never** embed an API key in client-side code (browser, mobile). This SDK is for servers only — it authenticates with a secret key that must never leave your backend.

## Configuration

```ts
const client = new QeetNotify({
  apiKey: process.env.QEETNOTIFY_API_KEY!, // required
  baseUrl: "https://notify.api.qeet.in", // default; override for staging/local
  timeoutMs: 10_000, // default; per-request timeout
  maxRetries: 2, // default; 429 + 5xx on idempotent calls
  headers: { "x-trace-id": traceId }, // sent on every request
  userAgent: "myapp/1.2.0", // prepended to the SDK's own User-Agent
  logger: { logRequest: (info) => console.log(info) },
  // fetch: customFetch,                        // override the fetch implementation
});
```

| Field        | Default                      | Notes                                                                         |
| ------------ | ---------------------------- | ----------------------------------------------------------------------------- |
| `apiKey`     | — (required)                 | Server-side secret key (`qn_live_…`), sent as `X-Qeet-Api-Key`                |
| `baseUrl`    | `https://notify.api.qeet.in` | Staging: `https://notify-staging.api.qeet.in`; local: `http://localhost:8080` |
| `timeoutMs`  | `10000`                      | Per-request timeout                                                           |
| `maxRetries` | `2`                          | Retry budget for `429`/`5xx` on idempotent requests                           |
| `headers`    | none                         | Sent on every request; cannot override reserved headers                       |
| `userAgent`  | none                         | Prepended to (not replacing) the SDK's own UA string                          |
| `logger`     | none (no-op)                 | Per-request observability hook                                                |
| `fetch`      | global `fetch`               | Override the fetch implementation (proxying, mocking, undici Agent)           |

## Resource reference

Every resource is a property directly on the client — one property access away, no nesting.

**Messaging** — `events` (trigger), `templates`, `workflows`, `notifications` (read-only delivery log).
**Subscribers** — `subscribers` (CRUD + preferences, devices, consent, DPDP data export).
**Deliverability** — `providers`, `suppressions`, `dlt`, `ndnc`, `dlq`.
**Operations** — `apiKeys`, `analytics`, `auditLogs`.

Plus `verifyWebhookSignature` / `constructEvent` for [inbound webhooks](#webhooks).

## Core concepts, in code

### Triggering events + idempotency

`events.trigger` is the send path. It resolves as soon as the event is accepted (HTTP 202); delivery is asynchronous. Every call carries an `Idempotency-Key` so a retry — the SDK's own automatic one, or your outer retry — is de-duplicated by the backend for 24h and never double-sends.

```ts
// The SDK generates and reuses an idempotency key for you.
await client.events.trigger({ event: "order.shipped", subscriber_id: "usr_123" });

// Pin your own key to make an outer, cross-process retry idempotent too.
await client.events.trigger({ event: "order.shipped", subscriber_id: "usr_123" }, { idempotencyKey: "order-9001-shipped" });
```

### Pagination

Every listable resource has an `all(...)` async iterator that walks offset pages lazily. Break out of the loop early and paging stops immediately.

```ts
for await (const sub of client.subscribers.all()) {
  console.log(sub.external_id);
}
```

The lower-level `list(...)` returning `{ data, total }` is still there if you want to drive `limit`/`offset` yourself.

### Webhooks

Qeet Notify calling your server is only trustworthy once you've checked the signature. Always verify against the **raw** request body — never a re-serialized one (`JSON.stringify(JSON.parse(body))` may reorder keys and break the check).

```ts
import express from "express";
import { constructEvent, WEBHOOK_SIGNATURE_HEADER, WEBHOOK_TIMESTAMP_HEADER } from "@qeet-notify/node";

app.post("/webhooks/qeet", express.raw({ type: "application/json" }), (req, res) => {
  try {
    const event = constructEvent(
      req.body, // a Buffer, thanks to express.raw()
      req.header(WEBHOOK_SIGNATURE_HEADER),
      req.header(WEBHOOK_TIMESTAMP_HEADER),
      process.env.QEETNOTIFY_WEBHOOK_SECRET!,
    );
    console.log(event.payload);
    res.sendStatus(200);
  } catch {
    res.status(400).send("bad signature");
  }
});
```

Deliveries are signed with `X-Qeet-Signature-256: sha256=<hmac>` and carry an `X-Qeet-Timestamp`. There is no `constructEventFromRequest(req)` helper — Node frameworks disagree on the request shape, and body-parsing middleware can make the original bytes unrecoverable. Configure your framework to hand you the raw body (Express: `express.raw()`; Fastify: a raw `Content-Type` parser) and pass it in.

### India compliance (DLT / DND)

```ts
// Register a DLT template (starts "pending" approval).
const { id } = await client.dlt.register({
  carrier: "jio",
  template_id_ext: "17071600…",
  template_name: "otp_login",
  category: "transactional",
  body_regex: String.raw`Your OTP is \d{6}`,
});

// Scrub before a promotional send.
if (await client.ndnc.check("+919812345678", "promotional")) {
  // skip this recipient
}
```

### Error handling

Every failed API call rejects with an `ApiError`. Inspect `status`/`code`, or use the `is*` predicates:

```ts
import { ApiError } from "@qeet-notify/node";

try {
  await client.subscribers.get("missing");
} catch (err) {
  if (err instanceof ApiError) {
    if (err.isNotFound()) {
      /* 404 */
    }
    if (err.isRateLimited()) await sleep((err.retryAfterSeconds ?? 1) * 1000);
    console.log(err.status, err.code, err.requestId); // requestId is from X-Request-Id
  }
}
```

`ValidationError` is thrown _synchronously_ before any request when a required argument is missing; `NetworkError` (a subclass of `ApiError`) covers DNS/TCP/TLS failures; `AuthError` covers a failed local webhook-signature check.

### Observability

`logger` is an optional hook invoked once per request, after retries settle, with method/path/status/duration/request-ID. The SDK core has zero logging dependencies.

```ts
const client = new QeetNotify({
  apiKey: process.env.QEETNOTIFY_API_KEY!,
  logger: {
    logRequest: ({ method, path, status, durationMs, requestId }) =>
      console.log(`${method} ${path} → ${status} (${durationMs}ms) ${requestId ?? ""}`),
  },
});
```

## Architecture

The public API is one client whose resources are organized (for source hygiene) into `messaging` / `subscribers` / `deliverability` / `operations` folders — but they're all flat properties on the client, one access away. A single shared `Transport` owns auth-header injection, retry/backoff, JSON, and typed errors. See [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) and [docs/design-decisions/](docs/design-decisions/).

## Testing your integration

The SDK doesn't ship a mock client — pass a `fetch` stub (or point `baseUrl` at a test server):

```ts
const client = new QeetNotify({
  apiKey: "qn_live_test",
  fetch: async () => new Response(`{"status":"accepted"}`, { status: 202, headers: { "content-type": "application/json" } }),
});
```

## Examples

Runnable examples live in [`examples/`](./examples): `trigger-event.ts`, `subscribers.ts`, `dlt-sms.ts`, and `express-webhook.ts`.

## Versioning and compatibility

Follows [Semantic Versioning](https://semver.org/). Currently **pre-1.0** — minor versions may include breaking changes, documented in [CHANGELOG.md](./CHANGELOG.md). Supported Node versions: ≥ 18.17, tested against 18.17 / 20 / 22 / 24.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## Security

See [SECURITY.md](./SECURITY.md) to report a vulnerability — please don't open a public issue.

## License

[MIT](./LICENSE)
