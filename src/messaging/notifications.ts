import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import { paginate } from "../transport/pagination.js";
import type { ListParams } from "../types/common.js";
import { required } from "../utils/validation.js";

/** One delivery-log entry. */
export interface Notification {
  id: string;
  workflow_run_id?: string;
  subscriber_id: string;
  channel: string;
  template_id?: string;
  status: string;
  provider?: string;
  provider_message_id?: string;
  content?: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

/** One provider-reported lifecycle event for a notification. */
export interface DeliveryEvent {
  id: string;
  event_type: string;
  provider: string;
  occurred_at: string;
}

/** A notification plus its delivery-event history, as returned by `notifications.get`. */
export interface NotificationDetail {
  notification: Notification;
  delivery_events: DeliveryEvent[];
}

/** Narrows a `notifications.list` call. */
export interface NotificationListParams extends ListParams {
  subscriber_id?: string;
  channel?: string;
  status?: string;
}

/** One page of a `notifications.list` call. */
export interface NotificationPage {
  data: Notification[];
  total: number;
}

/** Reads the delivery log — a read-only record of every notification produced. */
export class NotificationsService {
  constructor(private readonly t: Transport) {}

  async list(params: NotificationListParams = {}, opts?: RequestOpts): Promise<NotificationPage> {
    const env = await this.t.get<{ notifications?: Notification[]; total?: number }>("/v1/notifications", {
      ...opts,
      query: {
        limit: params.limit,
        offset: params.offset,
        subscriber_id: params.subscriber_id,
        channel: params.channel,
        status: params.status,
      },
    });
    return { data: env.notifications ?? [], total: env.total ?? 0 };
  }

  /** Iterates every matching notification across pages lazily. */
  all(params: NotificationListParams = {}, opts?: RequestOpts): AsyncGenerator<Notification, void, void> {
    return paginate((limit, offset) => this.list({ ...params, limit, offset }, opts), params.limit ?? 50, params.offset);
  }

  /** Returns a single notification with its delivery-event history. */
  get(id: string, opts?: RequestOpts): Promise<NotificationDetail> {
    required("id", id);
    return this.t.get<NotificationDetail>(`/v1/notifications/${encodeURIComponent(id)}`, opts);
  }
}
