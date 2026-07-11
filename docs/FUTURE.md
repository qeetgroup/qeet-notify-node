# Future work

Surfaces the Qeet Notify backend exposes (or plans to) that this SDK doesn't
cover yet. Tracked here so the gaps are explicit.

## Not yet wrapped

- **In-app / SSE stream.** The real-time in-app inbox runs on a separate,
  currently unauthenticated server (`:8082`): an SSE `stream`, a last-50
  notifications feed, and a mark-read `PATCH`. Streaming belongs more naturally
  in the browser/React SDK (`@qeet-notify/react`); a Node stream client could
  follow once the endpoint gains subscriber-token auth.
- **Inbound-only endpoints.** `GET /v1/unsubscribe` and the provider bounce
  callback `POST /v1/webhooks/email/{provider}` are received _by_ the platform,
  not called by an API client — intentionally out of scope.

## Roadmap (SDK-side)

- **`constructEventFromRequest` framework adapters.** Small opt-in helpers for
  Express/Fastify/Next.js route handlers that extract the raw body correctly, so
  callers don't have to wire `express.raw()` themselves.
- **Sandbox / test mode.** A dedicated test key so integration tests can exercise
  `trigger` without real sends, once the backend offers one.
- **Typed workflow steps.** `Workflow.steps` is `Record<string, unknown>[]` today
  (the DAG schema is still evolving); typed step builders once it stabilizes.

## Companion SDKs

- `qeet-notify-go` (`github.com/qeetgroup/qeet-notify-go`) — the Go server SDK.
- `qeet-notify-react` (`@qeet-notify/react`) — hooks/components for the in-app
  inbox and SSE stream.
