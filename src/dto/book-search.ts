import { z } from "zod";

const searchText = z.string().trim().max(200).default("");
const searchableText = searchText.refine(
  (value) => !value || /[^"\s\u0000-\u001f\u007f]/u.test(value),
  "Informe um texto para a busca.",
);

export function isValidIsbn(value: string): boolean {
  if (/^\d{9}[\dX]$/.test(value)) {
    const sum = [...value].reduce((total, digit, index) => total + (digit === "X" ? 10 : Number(digit)) * (10 - index), 0);
    return sum % 11 === 0;
  }
  if (/^\d{13}$/.test(value)) {
    const sum = [...value].reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 1 : 3), 0);
    return sum % 10 === 0;
  }
  return false;
}

export const bookSearchSchema = z.object({
  isbn: searchText.transform((value) => value.replace(/[\s-]/g, "").toUpperCase())
    .refine((value) => !value || isValidIsbn(value), "Informe um ISBN-10 ou ISBN-13 válido."),
  title: searchableText,
  author: searchableText,
  startIndex: z.number().int().min(0).max(10000).default(0),
}).refine((value) => Boolean(value.isbn || value.title || value.author), {
  message: "Informe um ISBN, título ou autor.",
  path: ["title"],
});

export type BookSearchInput = z.input<typeof bookSearchSchema>;
export type BookSearchQuery = z.output<typeof bookSearchSchema>;

// A API pode omitir qualquer campo de volumeInfo ou incluir campos novos.
const volumeInfoSchema = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
  authors: z.array(z.string()).optional(),
  publisher: z.string().optional(),
  publishedDate: z.string().optional(),
  description: z.string().optional(),
  industryIdentifiers: z.array(z.object({ type: z.string(), identifier: z.string() })).optional(),
  pageCount: z.number().int().nonnegative().optional(),
  categories: z.array(z.string()).optional(),
  language: z.string().optional(),
  imageLinks: z.object({ thumbnail: z.string().optional(), smallThumbnail: z.string().optional() }).optional(),
}).optional();

export const bookSearchResponseSchema = z.object({
  totalItems: z.number().int().nonnegative(),
  items: z.array(z.object({ id: z.string().min(1), volumeInfo: volumeInfoSchema })).default([]),
});

export type BookSearchResponse = z.output<typeof bookSearchResponseSchema>;

export function bookSearchTerms(query: BookSearchQuery): string {
  const text = (value: string) => value.replace(/["\u0000-\u001f\u007f]/g, " ").trim();
  return [
    query.isbn ? `isbn:${query.isbn}` : "",
    query.title ? `intitle:"${text(query.title)}"` : "",
    query.author ? `inauthor:"${text(query.author)}"` : "",
  ].filter(Boolean).join(" ");
}
