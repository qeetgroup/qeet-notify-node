import { describe, it, expect } from "vitest";
import { createHmac } from "node:crypto";
import { verifyWebhookSignature, constructEvent, AuthError } from "@/index.js";

function sign(secret: string, payload: string): string {
  return "sha256=" + createHmac("sha256", secret).update(payload).digest("hex");
}

describe("webhook verification", () => {
  const secret = "whsec_123";
  const payload = `{"event":"delivered","notification_id":"n1"}`;

  it("accepts a valid signature", () => {
    expect(() => verifyWebhookSignature(payload, sign(secret, payload), secret)).not.toThrow();
  });

  it("rejects wrong secret, tampered payload, missing prefix, and empty secret", () => {
    expect(() => verifyWebhookSignature(payload, sign(secret, payload), "wrong")).toThrow(AuthError);
    expect(() => verifyWebhookSignature(`{"event":"opened"}`, sign(secret, payload), secret)).toThrow(AuthError);
    expect(() => verifyWebhookSignature(payload, "deadbeef", secret)).toThrow(AuthError);
    expect(() => verifyWebhookSignature(payload, sign(secret, payload), "")).toThrow(AuthError);
  });

  it("constructEvent returns the parsed payload and timestamp", () => {
    const ev = constructEvent<{ event: string; notification_id: string }>(payload, sign(secret, payload), "1720000000", secret);
    expect(ev.timestamp).toBe("1720000000");
    expect(ev.payload.event).toBe("delivered");
    expect(ev.payload.notification_id).toBe("n1");
  });
});
