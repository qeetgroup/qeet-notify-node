import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";

/** The aggregate delivery funnel for the tenant. */
export interface DeliveryTotals {
  queued: number;
  sent: number;
  delivered: number;
  failed: number;
  opened: number;
}

/** Reads aggregate delivery metrics for the tenant. */
export class AnalyticsService {
  constructor(private readonly t: Transport) {}

  /** Returns the tenant's aggregate delivery funnel totals. */
  delivery(opts?: RequestOpts): Promise<DeliveryTotals> {
    return this.t.get<DeliveryTotals>("/v1/analytics/delivery", opts);
  }
}
