import { Transport } from "../transport/http.js";
import type { QeetNotifyConfig } from "./config.js";

import { EventsService, TemplatesService, WorkflowsService, NotificationsService } from "../messaging/index.js";
import { SubscribersService } from "../subscribers/index.js";
import { ProvidersService, SuppressionsService, DLTService, NDNCService, DLQService } from "../deliverability/index.js";
import { APIKeysService, AnalyticsService, AuditLogsService } from "../operations/index.js";

/**
 * The Qeet Notify API client. Construct once with `new QeetNotify(config)` and
 * reuse it; it is safe for concurrent use. Every resource sits directly on the
 * instance as a property — there is no nesting, so every resource is one
 * property access away: `client.events`, `client.subscribers`, `client.dlt`.
 */
export class QeetNotify {
  private readonly transport: Transport;

  // Messaging — sending notifications and the assets that shape them.
  readonly events: EventsService;
  readonly templates: TemplatesService;
  readonly workflows: WorkflowsService;
  readonly notifications: NotificationsService;

  // Subscribers — recipients, their preferences, devices, and consent.
  readonly subscribers: SubscribersService;

  // Deliverability — provider configs, suppression, India DLT/DND compliance,
  // and the dead-letter queue.
  readonly providers: ProvidersService;
  readonly suppressions: SuppressionsService;
  readonly dlt: DLTService;
  readonly ndnc: NDNCService;
  readonly dlq: DLQService;

  // Operations — tenant developer tooling: API keys, analytics, audit trail.
  readonly apiKeys: APIKeysService;
  readonly analytics: AnalyticsService;
  readonly auditLogs: AuditLogsService;

  constructor(config: QeetNotifyConfig) {
    const t = new Transport({
      apiKey: config.apiKey,
      baseUrl: config.baseUrl,
      timeoutMs: config.timeoutMs,
      maxRetries: config.maxRetries,
      headers: config.headers,
      userAgent: config.userAgent,
      logger: config.logger,
      fetch: config.fetch,
    });
    this.transport = t;

    this.events = new EventsService(t);
    this.templates = new TemplatesService(t);
    this.workflows = new WorkflowsService(t);
    this.notifications = new NotificationsService(t);

    this.subscribers = new SubscribersService(t);

    this.providers = new ProvidersService(t);
    this.suppressions = new SuppressionsService(t);
    this.dlt = new DLTService(t);
    this.ndnc = new NDNCService(t);
    this.dlq = new DLQService(t);

    this.apiKeys = new APIKeysService(t);
    this.analytics = new AnalyticsService(t);
    this.auditLogs = new AuditLogsService(t);
  }

  /** The configured base URL. */
  getBaseUrl(): string {
    return this.transport.getBaseUrl();
  }
}
