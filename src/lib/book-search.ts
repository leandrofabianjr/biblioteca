"use server";

import "server-only";

import { bookSearchSchema } from "@/dto/book-search";
import { getSession } from "@/lib/session";
import { queryBooks, type BookSearchResult } from "@/lib/book-search-service";

export async function searchBooks(input: unknown): Promise<BookSearchResult> {
  const session = await getSession();
  if (!session) return { ok: false, error: "unauthorized" };

  const parsed = bookSearchSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) return { ok: false, error: "configuration" };

  return queryBooks(parsed.data, apiKey);
}
