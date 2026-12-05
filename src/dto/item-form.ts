import { z } from "zod";
import { isValidIsbn } from "@/dto/book-search";

const optionalText = (max: number) => z.string().trim().max(max).transform((value) => value || null);
const nullableText = (max: number) => z.string().trim().max(max).nullable();
const isbnSchema = z.string().trim().transform((value) => value.replace(/[\s-]/g, "").toUpperCase()).refine((value) => !value || isValidIsbn(value), "Informe um ISBN válido.");
const coverSchema = z.string().trim().max(2048).refine((value) => {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password; } catch { return false; }
}, "Informe uma URL HTTPS válida.");
const pendingRelationSchema = z.object({ id: z.uuid(), type: z.enum(["author", "genre", "publisher", "location"]), label: z.string().trim().min(1).max(255) });

export const itemPayloadSchema = z.object({
  libraryUuid: z.uuid("Selecione uma biblioteca."),
  authorIds: z.array(z.uuid()),
  description: z.string().trim().min(1, "Informe a descrição.").max(255),
  genreIds: z.array(z.uuid()),
  locationUuid: z.uuid().nullable(),
  publisherIds: z.array(z.uuid()),
  year: z.number().int().min(0).max(9999),
  isbn: z.string().nullable().refine((value) => value === null || isValidIsbn(value), "Informe um ISBN válido."),
  coverUrl: z.string().nullable().refine((value) => value === null || coverSchema.safeParse(value).success, "Informe uma URL HTTPS válida."),
  subtitle: nullableText(1000),
  synopsis: nullableText(20000),
  language: nullableText(16),
  pageCount: z.number().int().positive().max(100000).nullable(),
  googleBooksVolumeId: nullableText(255),
  newRelations: z.array(pendingRelationSchema).max(100),
});

export const itemFormSchema = itemPayloadSchema.extend({
  locationUuid: z.union([z.literal(""), z.uuid()]).transform((value) => value || null),
  year: z.string().trim().min(1, "Informe o ano.").pipe(z.coerce.number<string>().int().min(0).max(9999)),
  isbn: isbnSchema.transform((value) => value || null),
  coverUrl: coverSchema.transform((value) => value || null),
  subtitle: optionalText(1000),
  synopsis: optionalText(20000),
  language: optionalText(16),
  pageCount: z.string().trim().refine((value) => !value || /^[0-9]+$/.test(value), "Informe um número válido.").transform((value) => value ? Number(value) : null).pipe(z.number().int().positive().max(100000).nullable()),
  googleBooksVolumeId: optionalText(255),
});

export type ItemFormInput = z.input<typeof itemFormSchema>;
export type ItemFormValues = z.output<typeof itemFormSchema>;
