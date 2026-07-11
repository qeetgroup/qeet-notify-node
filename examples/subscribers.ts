/**
 * Create a subscriber, set channel preferences, and list every subscriber via
 * the auto-paginating `all()` iterator.
 */
import { QeetNotify } from "@qeet-notify/node";

const client = new QeetNotify({ apiKey: process.env.QEETNOTIFY_API_KEY!, baseUrl: process.env.QEETNOTIFY_BASE_URL });

const { id } = await client.subscribers.create({
  external_id: "user-42",
  email: "ada@example.com",
  locale: "en",
  timezone: "Asia/Kolkata",
});
console.log("created subscriber", id);

await client.subscribers.updatePreferences(id, [
  { channel: "email", category: "product_updates", is_opted_in: true },
  { channel: "sms", category: "promotional", is_opted_in: false },
]);

for await (const sub of client.subscribers.all()) {
  console.log(sub.id, sub.external_id, sub.locale);
}
