import { describe, it, expect } from "vitest";
import { recordingClient, scriptedClient } from "../helpers/mock-transport.js";
import { ValidationError } from "@/index.js";

describe("events.trigger", () => {
  it("sends event/subscriber_id/payload and an auto-generated idempotency key", async () => {
    const { client, rec } = recordingClient(`{"status":"accepted"}`, { status: 202 });
    const res = await client.events.trigger({ event: "user.welcome", subscriber_id: "usr_1", payload: { name: "Sai" } });
    expect(res.status).toBe("accepted");
    expect(JSON.parse(rec.body)).toMatchObject({ event: "user.welcome", subscriber_id: "usr_1", payload: { name: "Sai" } });
    expect(rec.headers.get("idempotency-key")).toBeTruthy();
    expect(rec.headers.get("x-qeet-api-key")).toBe("qn_live_test");
  });

  it("throws ValidationError synchronously when event or subscriber_id is missing", () => {
    const { client } = recordingClient(`{}`);
    // Fail-fast validation runs before any request, so it throws rather than
    // returning a rejected promise (the qeet-id-node house pattern).
    expect(() => client.events.trigger({ event: "", subscriber_id: "u" })).toThrow(ValidationError);
    expect(() => client.events.trigger({ event: "x", subscriber_id: "" })).toThrow(ValidationError);
  });

  it("reuses the idempotency key across retries", async () => {
    const { client, calls } = scriptedClient([
      { status: 503, body: `{"error":"try again"}` },
      { status: 202, body: `{"status":"accepted"}` },
    ]);
    await client.events.trigger({ event: "user.welcome", subscriber_id: "usr_1" }, { idempotencyKey: "fixed-key" });
    expect(calls.length).toBe(2);
    expect(calls[0]!.headers.get("idempotency-key")).toBe("fixed-key");
    expect(calls[1]!.headers.get("idempotency-key")).toBe("fixed-key");
  });
});
