# Contributing

## Setup

```bash
git clone https://github.com/qeetgroup/qeet-notify-node
cd qeet-notify-node
pnpm install
pnpm check   # typecheck + lint + test
```

Requires Node ≥ 18.17 and pnpm 10.

## Conventions

- **Category folders, flat client.** Resources live under `src/messaging`,
  `src/subscribers`, `src/deliverability`, and `src/operations`, but every
  service is a flat property on `QeetNotify` — the folders are source-hygiene
  only. See [docs/design-decisions/ADR-0001-category-folders.md](docs/design-decisions/ADR-0001-category-folders.md).
- **Zero third-party runtime dependencies.** Only the Node runtime (`fetch`,
  `node:crypto`). devDependencies (tsup/vitest/eslint) are fine.
- **snake_case wire fields.** Request/response interfaces mirror the JSON exactly
  (`subscriber_id`, `created_at`) — no camelCase mapping layer. Method names and
  local options are camelCase.
- **Throw, don't return tuples.** Methods return `Promise<T>` and reject with an
  `ApiError`; fail-fast argument checks throw `ValidationError` synchronously.
- **Match the backend, not the OpenAPI spec.** List envelopes differ per resource
  (`{ subscribers, total }`, `{ workflows }`, `{ dead_letters }`, …) and the error
  body is flat (`{ error, code }`). Verify the real Go handler in the
  `qeet-notify` backend (`platform/api/handler/*.go`) before adding a typed shape.

## Tests

Run against a `fetch` stub (see `test/helpers/mock-transport.ts`), imported via
the `@/` path alias:

```bash
pnpm test
```

## Adding a new resource

1. Add the file under the right category folder (e.g. `src/deliverability/foo.ts`):
   a `class FooService { constructor(private readonly t: Transport) {} … }` with
   methods that take a final `opts?: RequestOpts`, validate ids with `required`,
   and decode list envelopes into `{ data, total }`.
2. Export the class and its types from that folder's `index.ts`.
3. Add the property to `QeetNotify` in `src/client/client.ts` and construct it.
4. Add a `*.test.ts` under `test/unit/`.
5. Update the resource table in `README.md` and the changelog.

## Reporting bugs

Open an issue with the exact call, expected vs. actual behavior, and (if
applicable) the `requestId` from the thrown `ApiError`.
