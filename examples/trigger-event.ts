/**
 * Fire a Qeet Notify event for a subscriber — the core send path.
 * Run with:  QEETNOTIFY_API_KEY=qn_live_… npx tsx examples/trigger-event.ts
 */
import { QeetNotify } from "@qeet-notify/node";

const client = new QeetNotify({
  apiKey: process.env.QEETNOTIFY_API_KEY!,
  baseUrl: process.env.QEETNOTIFY_BASE_URL, // undefined → production default
});

// The SDK auto-generates an Idempotency-Key and reuses it across its own
// retries; pass { idempotencyKey } to pin your own for end-to-end safe retries.
const res = await client.events.trigger({
  event: "user.welcome",
  subscriber_id: "usr_123",
  payload: { name: "Sai", plan: "pro" },
});

console.log("event", res.status); // "accepted"
