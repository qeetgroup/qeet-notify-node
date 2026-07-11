# Changelog

All notable changes to the Qeet Notify Node SDK are documented here. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — 2026-07-12

Initial release.

### Added

**Client**

- `new QeetNotify(config)` — one client, every resource a property directly on
  the instance (source-organized into messaging / subscribers / deliverability /
  operations folders, but flat on the client — no nesting).
- `QeetNotifyConfig`: `apiKey`, `baseUrl`, `timeoutMs`, `maxRetries`, `headers`,
  `userAgent`, `logger`, `fetch`.
- Authenticates with the `X-Qeet-Api-Key` header; default base URL
  `https://notify.api.qeet.in`.
- ESM + CommonJS builds, full TypeScript types, zero third-party runtime
  dependencies.

**Messaging** — `events.trigger` (idempotency-aware — an Idempotency-Key is
auto-generated and reused across retries, overridable via
`{ idempotencyKey }`), `templates` (CRUD, publish, `all()` pagination),
`workflows` (CRUD, activate/pause, runs, `all()`), `notifications` (read-only
delivery log: list with filters + get with delivery-event history).

**Subscribers** — `subscribers` (CRUD + `all()`, preferences get/update, DPDP
data export, push-device register/list/unregister, consent ledger list/append).

**Deliverability** — `providers` (CRUD), `suppressions` (list/create/delete),
`dlt` (India TRAI DLT register/list/update/delete), `ndnc` (list/check/register),
`dlq` (dead-letter list/get/redrive/discard). Plus outbound-webhook HMAC-SHA256
verification via `verifyWebhookSignature` / `constructEvent` (keyed off
`X-Qeet-Signature-256`, with the `X-Qeet-Timestamp` exposed on the event).

**Operations** — `apiKeys` (create returns the raw key once, list, revoke),
`analytics` (delivery funnel totals), `auditLogs` (filterable, `all()`).

**Cross-cutting**

- Auto-pagination: every listable resource has an `all(...)` async generator
  over offset/limit pages.
- Automatic retry with exponential backoff + jitter on `429`/`5xx` (idempotent
  requests only for `5xx`; a `trigger` with an Idempotency-Key counts as
  idempotent).
- Typed `ApiError` (with `status`/`code`/`requestId`/`retryAfterSeconds` and
  `is*` predicates) parsed from Qeet Notify's flat `{"error":…,"code":…}`
  envelope, plus `NetworkError`, `ValidationError`, `AuthError`.
- Optional per-request `logger` observability hook.

### Notes

Every resource, path, and field shape was verified directly against the live
Qeet Notify backend's chi route table and HTTP handlers — not assumed from the
OpenAPI spec. See [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md)
and [docs/design-decisions/](docs/design-decisions/).

[0.1.0]: https://github.com/qeetgroup/qeet-notify-node/releases/tag/v0.1.0
