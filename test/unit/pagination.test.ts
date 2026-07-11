import { describe, it, expect } from "vitest";
import { paginate } from "@/transport/pagination.js";

describe("paginate", () => {
  it("yields every item and stops on a short page", async () => {
    const data = [1, 2, 3, 4, 5];
    const fetchPage = async (limit: number, offset: number) => ({ data: data.slice(offset, offset + limit) });

    const seen: number[] = [];
    for await (const n of paginate(fetchPage, 2)) {
      seen.push(n);
    }
    expect(seen).toEqual([1, 2, 3, 4, 5]);
  });

  it("stops immediately on an empty first page", async () => {
    const seen: number[] = [];
    for await (const n of paginate(async () => ({ data: [] as number[] }), 2)) {
      seen.push(n);
    }
    expect(seen).toEqual([]);
  });

  it("respects a starting offset", async () => {
    const data = [1, 2, 3, 4, 5];
    const fetchPage = async (limit: number, offset: number) => ({ data: data.slice(offset, offset + limit) });

    const seen: number[] = [];
    for await (const n of paginate(fetchPage, 2, 3)) {
      seen.push(n);
    }
    expect(seen).toEqual([4, 5]);
  });
});
