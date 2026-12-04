import "server-only";

import { bookSearchResponseSchema, bookSearchTerms, type BookSearchQuery, type BookSearchResponse } from "@/dto/book-search";

export type BookSearchResult =
  | { ok: true; data: BookSearchResponse }
  | { ok: false; error: "unauthorized" | "invalid" | "unavailable" | "limit" | "configuration" };

export async function queryBooks(query: BookSearchQuery, apiKey: string, request: typeof fetch = fetch): Promise<BookSearchResult> {
  const url = new URL("https://www.googleapis.com/books/v1/volumes");
  url.searchParams.set("q", bookSearchTerms(query));
  url.searchParams.set("startIndex", String(query.startIndex));
  url.searchParams.set("maxResults", "10");
  url.searchParams.set("printType", "books");

  try {
    const response = await request(url, {
      cache: "no-store",
      headers: { "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(10000),
    });
    if (response.status === 429) return { ok: false, error: "limit" };
    if (response.status === 403) {
      const body: unknown = await response.json().catch(() => null);
      const error = typeof body === "object" && body !== null && "error" in body ? body.error : null;
      const errors = typeof error === "object" && error !== null && "errors" in error && Array.isArray(error.errors) ? error.errors : [];
      if (errors.some((entry: unknown) => typeof entry === "object" && entry !== null && "reason" in entry && typeof entry.reason === "string" && /quota|limit/i.test(entry.reason))) {
        return { ok: false, error: "limit" };
      }
    }
    if (!response.ok) return { ok: false, error: "unavailable" };
    const data = bookSearchResponseSchema.safeParse(await response.json());
    if (!data.success) return { ok: false, error: "unavailable" };
    return { ok: true, data: data.data };
  } catch {
    return { ok: false, error: "unavailable" };
  }
}
