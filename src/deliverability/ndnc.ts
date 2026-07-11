import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import { required } from "../utils/validation.js";

/** One national Do-Not-Call registry row (hash only). */
export interface NdncEntry {
  phone_hash: string;
  category: string;
  source: string;
  created_at: string;
}

/**
 * Queries and manages the national Do-Not-Call (DND) registry. Entries are
 * national reference data (not tenant-scoped) — a listed number is suppressed
 * for every sender.
 */
export class NDNCService {
  constructor(private readonly t: Transport) {}

  /** Returns registered DND entries, newest first (backend default 100, max 500). */
  async list(limit?: number, opts?: RequestOpts): Promise<NdncEntry[]> {
    const env = await this.t.get<{ ndnc?: NdncEntry[] }>("/v1/ndnc", { ...opts, query: { limit } });
    return env.ndnc ?? [];
  }

  /** Reports whether `phone` is on the DND list for the given category (omit to check any). Read-only. */
  async check(phone: string, category?: string, opts?: RequestOpts): Promise<boolean> {
    required("phone", phone);
    const out = await this.t.get<{ registered: boolean }>("/v1/ndnc/check", { ...opts, query: { phone, category } });
    return out.registered;
  }

  /** Adds a phone to the national DND list (category defaults to "all"). Idempotent. */
  register(phone: string, category?: string, opts?: RequestOpts): Promise<void> {
    required("phone", phone);
    return this.t.post("/v1/ndnc", category ? { phone, category } : { phone }, opts);
  }
}
