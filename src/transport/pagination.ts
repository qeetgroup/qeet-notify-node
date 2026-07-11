/**
 * Walks offset-paginated pages lazily, yielding one item at a time via an async
 * generator — the Node analogue of the Go SDK's `iter.Seq2[T, error]`. Errors
 * propagate as normal thrown/rejected exceptions instead of a `(zero, err)`
 * pair, since that's the idiomatic way to signal failure from a generator.
 *
 *   for await (const sub of paginate((limit, offset) => client.subscribers.list({ limit, offset }), 50)) { ... }
 *
 * `fetchPage` returns a page's items for a given `(limit, offset)`. Paging stops
 * when a page comes back shorter than `pageSize` — the standard offset-pagination
 * end-of-collection signal, robust whether the backend's `total` is a global
 * count or just the current page length.
 */
export async function* paginate<T>(
  fetchPage: (limit: number, offset: number) => Promise<{ data: T[] }>,
  pageSize: number,
  startOffset = 0,
): AsyncGenerator<T, void, void> {
  const size = pageSize > 0 ? pageSize : 50;
  let offset = startOffset < 0 ? 0 : startOffset;
  for (;;) {
    const page = await fetchPage(size, offset);
    for (const item of page.data) {
      yield item;
    }
    offset += page.data.length;
    if (page.data.length < size) return;
  }
}
