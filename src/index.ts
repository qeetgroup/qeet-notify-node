/**
 * The official server-side Node.js/TypeScript SDK for Qeet Notify — the
 * multi-channel transactional notification platform (email, SMS, WhatsApp,
 * in-app, push, webhooks): trigger events, and manage subscribers, templates,
 * workflows, providers, and every other management resource.
 *
 * Authenticate with a secret API key (`qn_live_…`); never embed it in
 * browser/client-side code. The package has zero third-party runtime
 * dependencies — only the Node.js runtime (`fetch`, `node:crypto`).
 *
 *   import { QeetNotify } from "@qeet-notify/node";
 *
 *   const client = new QeetNotify({ apiKey: process.env.QEETNOTIFY_API_KEY! });
 *   await client.events.trigger({ event: "user.welcome", subscriber_id: "usr_123" });
 *
 * Every resource sits directly on the client as a property — there is no
 * nesting, so every resource is one property access away: `client.events`,
 * `client.subscribers`, `client.dlt`.
 */
export { QeetNotify } from "./client/index.js";
export type { QeetNotifyConfig, RequestOpts } from "./client/index.js";

export { SDK_VERSION as VERSION } from "./version.js";

export { ApiError, NetworkError, ValidationError, AuthError } from "./errors/index.js";

export type { Logger, ListParams, Page, CreatedResource } from "./types/index.js";

export { verifyWebhookSignature, constructEvent, WEBHOOK_SIGNATURE_HEADER, WEBHOOK_TIMESTAMP_HEADER } from "./utils/webhook.js";
export type { WebhookEvent } from "./utils/webhook.js";

export * from "./messaging/index.js";
export * from "./subscribers/index.js";
export * from "./deliverability/index.js";
export * from "./operations/index.js";
