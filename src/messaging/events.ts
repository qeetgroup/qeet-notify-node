import { randomBytes } from "node:crypto";
import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import { required } from "../utils/validation.js";

/** The body of `events.trigger`. */
export interface TriggerEventInput {
  /** The named trigger, e.g. "user.welcome". Required. */
  event: string;
  /** The recipient's external ID. Required. */
  subscriber_id: string;
  /** Free-form template data merged into the notification. */
  payload?: Record<string, unknown>;
}

/** The accepted-event acknowledgement (HTTP 202). */
export interface TriggerResult {
  status: string;
}

/** Per-call options for `events.trigger`. */
export interface TriggerOpts extends RequestOpts {
  /**
   * Pin the Idempotency-Key sent with this call. The backend de-duplicates
   * events by (tenant, key) for 24h, so reusing a key makes a retry safe. If
   * unset, the SDK generates a random key and reuses it across the transport's
   * own automatic retries.
   */
  idempotencyKey?: string;
}

/** Triggers notification events — the core send path. */
export class EventsService {
  constructor(private readonly t: Transport) {}

  /**
   * Fires a named event for a subscriber, fanning out to every workflow that
   * matches. Resolves once the event is accepted (HTTP 202); delivery happens
   * asynchronously. Idempotency-aware — see `TriggerOpts.idempotencyKey`.
   */
  trigger(input: TriggerEventInput, opts: TriggerOpts = {}): Promise<TriggerResult> {
    required("event", input.event);
    required("subscriber_id", input.subscriber_id);
    const key = opts.idempotencyKey ?? `idem_${randomBytes(16).toString("hex")}`;
    return this.t.post<TriggerResult>("/v1/events", input, {
      idempotent: true,
      headers: { "idempotency-key": key },
      signal: opts.signal,
    });
  }
}
