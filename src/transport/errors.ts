import { ApiError } from "../errors/index.js";
import { retryAfterMs } from "./retry.js";

/**
 * Maps a non-2xx response body to an `ApiError`. Qeet Notify's error envelope
 * is flat — `{"error":"<message>","code":"<optional>"}` — and many handlers
 * emit it via the equivalent of `http.Error` (so a trailing newline is common).
 * A body that isn't JSON at all (a proxy's text/HTML error page) still produces
 * a usable `ApiError` from the trimmed raw text.
 */
export function parseErrorBody(status: number, body: string, res: Response): ApiError {
  let code = "";
  let message = "";
  try {
    const env = JSON.parse(body) as { error?: string; code?: string };
    message = env.error ?? "";
    code = env.code ?? "";
  } catch {
    // non-JSON body (e.g. an HTML/text error page from a proxy) — fall through
  }
  if (!message) message = body.trim();
  if (!message) message = `request failed with status ${status}`;
  if (!code) code = `http_${status}`;

  const requestId = res.headers.get("x-request-id") ?? undefined;
  const retryAfter = retryAfterMs(res.headers);
  return new ApiError({
    status,
    code,
    message,
    requestId,
    retryAfterSeconds: retryAfter > 0 ? Math.round(retryAfter / 1000) : undefined,
  });
}
