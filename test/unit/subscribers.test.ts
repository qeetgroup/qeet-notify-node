import { describe, it, expect } from "vitest";
import { QeetNotify } from "@/index.js";

interface Sub {
  id: string;
  external_id: string;
  locale: string;
  timezone: string;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

function pagingClient(subs: Sub[]): { client: QeetNotify; pages: () => number } {
  let pages = 0;
  const fetchStub = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(typeof input === "string" ? input : input.toString());
    if (url.pathname === "/v1/subscribers" && (init?.method ?? "GET") === "GET") {
      pages++;
      const limit = Number(url.searchParams.get("limit") ?? "50");
      const offset = Number(url.searchParams.get("offset") ?? "0");
      const page = subs.slice(offset, offset + limit);
      return new Response(JSON.stringify({ subscribers: page, total: subs.length }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const client = new QeetNotify({ apiKey: "qn_live_test", fetch: fetchStub });
  return { client, pages: () => pages };
}

const mkSub = (id: string, ext: string): Sub => ({
  id,
  external_id: ext,
  locale: "en",
  timezone: "UTC",
  is_deleted: false,
  created_at: "2026-07-01T00:00:00Z",
  updated_at: "2026-07-01T00:00:00Z",
});

describe("subscribers.all", () => {
  it("walks offset pages until a short page", async () => {
    const subs = [mkSub("s1", "u1"), mkSub("s2", "u2"), mkSub("s3", "u3")];
    const { client, pages } = pagingClient(subs);

    const got: string[] = [];
    for await (const s of client.subscribers.all({ limit: 2 })) {
      got.push(s.id);
    }
    expect(got).toEqual(["s1", "s2", "s3"]);
    // pageSize 2 over 3 items → page[0:2] (full), page[2:3] (short) → 2 pages.
    expect(pages()).toBe(2);
  });
});
