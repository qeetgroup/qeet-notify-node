# Architecture

## Category folders, one flat client

Resources are grouped into four source folders — `src/messaging`,
`src/subscribers`, `src/deliverability`, `src/operations` — each with an
`index.ts` barrel. This is a **source-organization convenience only**: every
service is constructed in `src/client/client.ts` and exposed as a flat property
on `QeetNotify`, so `client.events`, `client.subscribers`, and `client.dlt` are
all one property access away, exactly like the Go SDK's `client.Events`. Unlike
Go (where a package-per-resource split hits import cycles), TypeScript/ESM has
no cycle constraint, so folders are free. See
[ADR-0001](../design-decisions/ADR-0001-category-folders.md).

Each resource is a class holding the shared `Transport`:

```ts
export class SubscribersService {
  constructor(private readonly t: Transport) {}

  get(id: string, opts?: RequestOpts): Promise<Subscriber> {
    required("id", id);
    return this.t.get<Subscriber>(`/v1/subscribers/${encodeURIComponent(id)}`, opts);
  }
}
```

## The transport layer

`src/transport/http.ts` is the single HTTP engine every service shares:

| File                      | Owns                                                                                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `transport/http.ts`       | The `Transport` class: `X-Qeet-Api-Key` header, per-request headers, JSON (de)serialization, timeout via `AbortController`, and the retry loop |
| `transport/retry.ts`      | `shouldRetry` (429 always; 5xx only when idempotent), `Retry-After` parsing, exponential backoff + jitter                                      |
| `transport/errors.ts`     | `parseErrorBody` — maps Qeet Notify's flat `{ error, code }` body onto `ApiError`                                                              |
| `transport/fetch.ts`      | `buildUrl` + `rawFetch` (wraps a rejected fetch in `NetworkError`)                                                                             |
| `transport/pagination.ts` | The offset-walking `paginate` async generator every `all()` uses                                                                               |

It uses the runtime global `fetch` and `node:crypto` only — no runtime
dependencies. The `fetch` implementation is injectable via `config.fetch`, which
is also the test seam (`test/helpers/mock-transport.ts`).

## Errors: throw, don't return

Methods return `Promise<T>` and reject with an `ApiError` (base class, with
`status`/`code`/`requestId`/`retryAfterSeconds` and `isUnauthorized()` /
`isForbidden()` / `isNotFound()` / `isRateLimited()`). `NetworkError` subclasses
it for transport failures. `ValidationError` is thrown _synchronously_ by
`required(...)` before any request — a fail-fast check, not a server response.
`AuthError` is thrown by the local webhook-signature check.

## Offset pagination

Qeet Notify lists are offset/limit paginated (`?limit=&offset=`), not cursor
based. `paginate(fetchPage, pageSize, startOffset)` walks pages until one comes
back shorter than `pageSize` — the standard offset EOF signal, correct whether
the backend's `total` is a global count or just the current page length. Each
`list` decodes into a per-resource envelope (`{ subscribers, total }`,
`{ workflows }`, …) because the JSON slice key differs by endpoint. See
[ADR-0002](../design-decisions/ADR-0002-offset-pagination.md).

## Idempotency-aware event sending

`events.trigger` attaches an `Idempotency-Key` (auto-generated via
`randomBytes`, or caller-pinned) and marks the request idempotent so the retry
loop may retry it safely — the backend de-duplicates on the key for 24h. The
transport's per-request `headers` option carries the key without touching
client-wide config. See
[ADR-0003](../design-decisions/ADR-0003-idempotency-by-default.md).

## Wire format: snake_case

Request/response interfaces mirror the JSON exactly in snake_case
(`subscriber_id`, `created_at`) — no camelCase mapping layer, which would risk
corrupting free-form `metadata`/`payload` maps and drift from the backend.
Method names and local option bags are camelCase. See
[ADR-0004](../design-decisions/ADR-0004-flat-error-envelope.md) for the error
body mapping.
