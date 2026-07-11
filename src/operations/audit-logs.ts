import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import { paginate } from "../transport/pagination.js";
import type { ListParams } from "../types/common.js";

/** One audit-trail entry. */
export interface AuditLog {
  id: string;
  actor_type: string;
  actor_id: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  old_value?: Record<string, unknown>;
  new_value?: Record<string, unknown>;
  ip_address?: string;
  occurred_at: string;
}

/** Narrows an `auditLogs.list` call. `from`/`to` are RFC3339 timestamps. */
export interface AuditLogListParams extends ListParams {
  action?: string;
  resource_type?: string;
  actor_id?: string;
  from?: string;
  to?: string;
}

/** One page of an `auditLogs.list` call. */
export interface AuditLogPage {
  data: AuditLog[];
  total: number;
}

/** Reads the tenant's audit trail. */
export class AuditLogsService {
  constructor(private readonly t: Transport) {}

  async list(params: AuditLogListParams = {}, opts?: RequestOpts): Promise<AuditLogPage> {
    const env = await this.t.get<{ logs?: AuditLog[]; total?: number }>("/v1/audit-logs", {
      ...opts,
      query: {
        limit: params.limit,
        offset: params.offset,
        action: params.action,
        resource_type: params.resource_type,
        actor_id: params.actor_id,
        from: params.from,
        to: params.to,
      },
    });
    return { data: env.logs ?? [], total: env.total ?? 0 };
  }

  /** Iterates every matching audit-log entry across pages lazily. */
  all(params: AuditLogListParams = {}, opts?: RequestOpts): AsyncGenerator<AuditLog, void, void> {
    return paginate((limit, offset) => this.list({ ...params, limit, offset }, opts), params.limit ?? 50, params.offset);
  }
}
