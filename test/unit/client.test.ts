import { describe, it, expect } from "vitest";
import { recordingClient } from "../helpers/mock-transport.js";
import { ApiError, QeetNotify } from "@/index.js";

describe("client", () => {
  it("injects the X-Qeet-Api-Key and prepends the User-Agent", async () => {
    const { client, rec } = recordingClient(`{"queued":0,"sent":0,"delivered":0,"failed":0,"opened":0}`, {
      configOverrides: { userAgent: "myapp/1.0" },
    });
    await client.analytics.delivery();
    expect(rec.headers.get("x-qeet-api-key")).toBe("qn_live_test");
    expect(rec.headers.get("user-agent")).toMatch(/^myapp\/1\.0 qeet-notify-node\//);
  });

  it("trims a trailing slash on baseUrl", () => {
    const client = new QeetNotify({ apiKey: "qn_live_test", baseUrl: "https://notify-staging.api.qeet.in/" });
    expect(client.getBaseUrl()).toBe("https://notify-staging.api.qeet.in");
  });

  it("rejects with an ApiError parsed from the flat error envelope", async () => {
    const { client } = recordingClient(`{"error":"not found"}`, { status: 404 });
    await expect(client.subscribers.get("missing")).rejects.toBeInstanceOf(ApiError);
    try {
      await client.subscribers.get("missing");
    } catch (e) {
      const err = e as ApiError;
      expect(err.status).toBe(404);
      expect(err.message).toBe("not found");
      expect(err.isNotFound()).toBe(true);
    }
  });
});
