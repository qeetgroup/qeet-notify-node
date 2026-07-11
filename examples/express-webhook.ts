/**
 * Verify inbound Qeet Notify webhook deliveries in an Express handler.
 *
 * The key detail: mount `express.raw()` for this route so `req.body` is the
 * exact bytes that were signed — a JSON-parsed body cannot be re-serialized
 * byte-for-byte, which would break signature verification.
 *
 *   npm install express && QEETNOTIFY_WEBHOOK_SECRET=… npx tsx examples/express-webhook.ts
 */
import express from "express";
import { constructEvent, AuthError, WEBHOOK_SIGNATURE_HEADER, WEBHOOK_TIMESTAMP_HEADER } from "@qeet-notify/node";

const app = express();
const secret = process.env.QEETNOTIFY_WEBHOOK_SECRET!;

app.post("/webhooks/qeet", express.raw({ type: "application/json" }), (req, res) => {
  try {
    const event = constructEvent(req.body as Buffer, req.header(WEBHOOK_SIGNATURE_HEADER), req.header(WEBHOOK_TIMESTAMP_HEADER), secret);
    console.log(`verified webhook (ts=${event.timestamp}):`, event.payload);
    res.sendStatus(200);
  } catch (err) {
    if (err instanceof AuthError) {
      res.status(400).send("bad signature");
      return;
    }
    throw err;
  }
});

app.listen(8090, () => console.log("listening on :8090"));
