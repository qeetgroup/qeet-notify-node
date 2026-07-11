import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import type { CreatedResource } from "../types/common.js";
import { required } from "../utils/validation.js";

/** A reason a value is on the suppression list. */
export type SuppressionReason = "hard_bounce" | "spam_complaint" | "manual" | "unsubscribe" | "ndnc";

/** One suppression-list entry (hash only; plaintext is never stored). */
export interface Suppression {
  id: string;
  channel: string;
  value_hash: string;
  reason: string;
  created_at: string;
}

/** The body of `suppressions.create`. Channel and value are required; value is the plaintext address (hashed server-side). */
export interface CreateSuppressionInput {
  channel: string;
  value: string;
  reason?: SuppressionReason;
}

/** Manages the tenant's suppression list — addresses that must never be sent to. */
export class SuppressionsService {
  constructor(private readonly t: Transport) {}

  /** Returns the suppression list, optionally filtered by channel. */
  async list(channel?: string, opts?: RequestOpts): Promise<Suppression[]> {
    const env = await this.t.get<{ suppressions?: Suppression[] }>("/v1/suppressions", { ...opts, query: { channel } });
    return env.suppressions ?? [];
  }

  /** Adds an address to the suppression list; resolves with the new entry ID. Idempotent. */
  create(input: CreateSuppressionInput, opts?: RequestOpts): Promise<CreatedResource> {
    required("channel", input.channel);
    required("value", input.value);
    return this.t.post<CreatedResource>("/v1/suppressions", input, opts);
  }

  /** Removes an address from the suppression list, re-enabling sends. */
  delete(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.delete(`/v1/suppressions/${encodeURIComponent(id)}`, opts);
  }
}
