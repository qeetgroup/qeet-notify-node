# ADR-0004: Parse Qeet Notify's flat error envelope

**Status:** Accepted

## Context

The `qeet-id-node` reference SDK parses a nested error body:
`{"error":{"code":"...","message":"..."}}`. Qeet Notify does not. Its handlers
return a **flat** shape — `{"error":"<message>","code":"<optional>"}` — and many
emit it via the equivalent of `http.Error` (text/plain, trailing newline). Some
failures aren't JSON at all (a proxy's HTML/text error page).

## Decision

`parseErrorBody` (in `src/transport/errors.ts`) maps the response onto the same
typed `ApiError` using Qeet Notify's flat shape:

- `error` → `message`, `code` → `code`.
- If the body isn't JSON (or has no `error`), the trimmed raw body becomes the
  `message`.
- If still empty, fall back to `request failed with status <n>`; a missing
  `code` falls back to `http_<status>`.

The `ApiError` class, its `is*` predicates, and `retryAfterSeconds` handling are
unchanged from the house design — only the body parsing differs.

## Why

- **Match the backend, not the reference SDK.** Copying qeet-id's nested parser
  would silently drop every Qeet Notify error message (the `error.message` path
  never matches), leaving callers with empty errors.
- **Never lose a message.** Falling back to the raw bytes means even a non-JSON
  gateway error produces a readable `ApiError`.

## Related: snake_case wire fields

Request/response interfaces mirror the JSON exactly in snake_case, with no
camelCase mapping layer — the same precedent as the Go SDK's struct tags. A
mapping layer would risk corrupting free-form `metadata`/`payload` maps and
drift from the backend as it evolves. Method names and local option bags stay
camelCase.
