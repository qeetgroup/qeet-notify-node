# ADR-0002: Offset pagination with a short-page EOF signal

**Status:** Accepted

## Context

The `qeet-id-node` reference SDK paginates with opaque cursors (`next_cursor`).
Qeet Notify's list endpoints don't — they accept `?limit=`/`?offset=` and return
a page plus a `total`. And `total` is inconsistent: for subscribers,
notifications, and audit logs it's a global `COUNT(*)`, but for templates and
workflows the handler sets it to the length of the _current page_.

## Decision

`paginate(fetchPage, pageSize, startOffset)` (in `src/transport/pagination.ts`)
is an async generator that walks by offset and stops when a page comes back
**shorter than `pageSize`** — the standard offset EOF signal. It does **not**
use `total` to decide when to stop. Each resource's `all()` wraps it; each
`list()` still returns `{ data, total }` for callers driving pages by hand.

## Why

- **Correct for both `total` shapes.** A short page is an unambiguous EOF whether
  `total` is a global count or a per-page length. Using `offset >= total` would
  terminate early on templates/workflows the moment a full page came back.
- **Cost:** for a collection whose size is an exact multiple of the page size,
  one extra request returns an empty page before paging stops — normal offset
  paginator behavior.

## Consequences

Each `list` decodes into a per-resource envelope (`{ subscribers, total }`,
`{ workflows }`, `{ dead_letters }`, …) rather than a single generic helper,
since the JSON slice key differs by endpoint.
