import { describe, it, expect } from "vitest";
import { scriptedClient } from "../helpers/mock-transport.js";
import { ApiError } from "@/index.js";

describe("transport retry + errors", () => {
  it("retries on 429 then succeeds", async () => {
    const { client, calls } = scriptedClient([
      { status: 429, body: `{"error":"slow down"}`, headers: { "retry-after": "0" } },
      { status: 200, body: `{"queued":0,"sent":0,"delivered":0,"failed":0,"opened":1}` },
    ]);
    const totals = await client.analytics.delivery();
    expect(calls.length).toBe(2);
    expect(totals.opened).toBe(1);
  });

  it("does not retry a non-idempotent 5xx", async () => {
    const { client, calls } = scriptedClient([{ status: 502, body: `{"error":"upstream down"}` }]);
    await expect(client.subscribers.create({ external_id: "u1" })).rejects.toBeInstanceOf(ApiError);
    expect(calls.length).toBe(1);
  });

  it("parses a flat error envelope with a code", async () => {
    const { client } = scriptedClient([{ status: 403, body: `{"error":"scope read cannot POST","code":"forbidden_scope"}` }]);
    await expect(client.subscribers.create({ external_id: "u1" })).rejects.toMatchObject({
      status: 403,
      code: "forbidden_scope",
      message: "scope read cannot POST",
    });
  });

  it("parses a non-JSON error body as the message", async () => {
    const { client } = scriptedClient([{ status: 401, body: "missing X-Qeet-Api-Key\n" }]);
    await expect(client.analytics.delivery()).rejects.toMatchObject({ status: 401, message: "missing X-Qeet-Api-Key" });
  });
});
