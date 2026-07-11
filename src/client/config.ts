import type { Logger } from "../types/common.js";

/** Configures the client. `apiKey` is required (a server-side `qn_live_…` key). */
export interface QeetNotifyConfig {
  apiKey: string;

  /** Overrides the default https://notify.api.qeet.in — set it to point at staging (https://notify-staging.api.qeet.in) or a local dev server (http://localhost:8080). */
  baseUrl?: string;

  /** Per-request timeout in milliseconds (default 10_000). */
  timeoutMs?: number;

  /** Retry budget for 429/5xx on idempotent requests (default 2). A trigger carrying an Idempotency-Key counts as idempotent. */
  maxRetries?: number;

  /** Sent on every request — an escape hatch for tracing headers or forward-compatible options. Cannot override the X-Qeet-Api-Key, Accept, Content-Type, or User-Agent headers. */
  headers?: Record<string, string>;

  /** Prepended to the SDK's own User-Agent string (e.g. "myapp/1.2.0") rather than replacing it — API-side observability can still attribute traffic to this SDK version. */
  userAgent?: string;

  /** Optional per-request observability hook. Omitting it is a no-op. */
  logger?: Logger;

  /** Overrides the fetch implementation entirely (custom proxying, mocking in tests, undici Agent config, etc). Defaults to the runtime global `fetch`. */
  fetch?: typeof fetch;
}
