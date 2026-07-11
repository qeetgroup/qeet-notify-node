# ADR-0003: Idempotency by default on events.trigger

**Status:** Accepted

## Context

`POST /v1/events` is the core send path and the one high-frequency write. The
backend supports an `Idempotency-Key` header (Redis `SETNX`, 24h TTL): a
duplicate request with the same (tenant, key) replays the original response
instead of re-queuing the event. The transport already retries `429` and — for
idempotent requests — `5xx`. A naive `trigger` that retried a `POST` without a
stable key would risk double-sending.

## Decision

- `events.trigger` generates a random `Idempotency-Key` (via
  `node:crypto.randomBytes`, zero dependencies) for every call, attaches it as a
  per-request header, and marks the request idempotent so the retry loop may
  retry it — safely, because every retry carries the _same_ key.
- Callers can override the key with `{ idempotencyKey }` in the options bag to
  make an outer, cross-process retry idempotent too.

## Why

- Makes the safe thing the default: a transient blip on a welcome email never
  sends two.
- Zero third-party dependencies — no UUID library, just `node:crypto`.

## Implementation note

`Transport.RequestOptions` gained a per-request `headers` field, applied after
the client-wide `headers` and before the reserved
`X-Qeet-Api-Key`/`Accept`/`Content-Type`/`User-Agent` headers, so the key rides
along on a single call without touching global config.
