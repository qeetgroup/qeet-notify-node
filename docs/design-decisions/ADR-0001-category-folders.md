# ADR-0001: Category folders, one flat client

**Status:** Accepted

## Context

The SDK wraps ~13 resource groups. They needed a source layout. The Go SDK
(`qeet-notify-go`) keeps everything in one flat package because a
package-per-resource split hits Go import-cycle walls. TypeScript/ESM has no
such constraint, so the layout question is open.

## Decision

Group resources into four folders — `messaging`, `subscribers`,
`deliverability`, `operations` — each with an `index.ts` barrel. But construct
every service in `client.ts` and expose it as a **flat property** on
`QeetNotify` (`client.events`, `client.dlt`, …). The folders are a
source-organization convenience; they are not a nested public namespace.

## Why

- **Discoverability without nesting.** `client.<tab>` in an editor lists every
  resource; there's no `client.deliverability.dlt` indirection to remember.
- **Parity with the Go SDK's flat client.** Both SDKs present the same one-hop
  surface, so switching languages doesn't change the mental model.
- **Folders keep files navigable.** ~13 resources in one directory is noisier
  than four themed folders, and ESM has no cycle cost for the split.

## Rejected alternative: nested namespaces

Exposing `client.deliverability.dlt.register(...)` was rejected — it adds a
property hop for zero benefit and diverges from the Go SDK's flat shape.
