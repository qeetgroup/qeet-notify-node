/**
 * Optional per-request observability hook, invoked once per call after the
 * retry loop settles (success or final failure). Never blocks or alters the
 * request/response — implement it for structured logging or metrics, not
 * control flow. Leaving it unset is a no-op — no logging dependency is baked
 * into the core SDK.
 */
export interface Logger {
  logRequest(info: { method: string; path: string; status: number; durationMs: number; requestId?: string }): void;
}

/**
 * Common list-query parameters. Qeet Notify lists are offset/limit paginated
 * (the backend defaults `limit` to 50, max 200). Individual resources extend
 * this where the backend supports more filters.
 */
export interface ListParams {
  limit?: number;
  offset?: number;
}

/** A single page of an offset-paginated list, plus the backend's reported total. */
export interface Page<T> {
  data: T[];
  total: number;
}

/** The result of a create call that returns just the new resource's ID. */
export interface CreatedResource {
  id: string;
}
