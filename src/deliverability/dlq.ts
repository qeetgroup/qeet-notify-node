import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import { required } from "../utils/validation.js";

/** One dead-lettered job. `payload` is the original, unparsed job body. */
export interface DeadLetter {
  id: string;
  channel: string;
  subject: string;
  payload: unknown;
  error?: string;
  attempts: number;
  status: string;
  created_at: string;
  resolved_at?: string;
}

/** Narrows a `dlq.list` call (backend default limit 50, max 200). */
export interface DlqListParams {
  status?: string;
  channel?: string;
  limit?: number;
}

/** Inspects and manages the dead-letter queue — jobs that exhausted their retries. */
export class DLQService {
  constructor(private readonly t: Transport) {}

  async list(params: DlqListParams = {}, opts?: RequestOpts): Promise<DeadLetter[]> {
    const env = await this.t.get<{ dead_letters?: DeadLetter[] }>("/v1/dlq", {
      ...opts,
      query: { status: params.status, channel: params.channel, limit: params.limit },
    });
    return env.dead_letters ?? [];
  }

  get(id: string, opts?: RequestOpts): Promise<DeadLetter> {
    required("id", id);
    return this.t.get<DeadLetter>(`/v1/dlq/${encodeURIComponent(id)}`, opts);
  }

  /** Republishes a pending dead-lettered job back onto its original channel subject. */
  redrive(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.post(`/v1/dlq/${encodeURIComponent(id)}/redrive`, undefined, opts);
  }

  /** Marks a pending dead-lettered job discarded without redriving it. */
  discard(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.delete(`/v1/dlq/${encodeURIComponent(id)}`, opts);
  }
}
