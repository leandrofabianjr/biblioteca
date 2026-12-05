import { z } from "zod";

import { listQuerySchema } from "@/dto/common";

const relationIdsSchema = z.array(z.uuid()).catch([]).default([]);
const optionalYearSchema = z
  .union([z.literal(""), z.coerce.number().int().min(0).max(9999)])
  .transform((value) => (value === "" ? undefined : value))
  .optional()
  .catch(undefined);

export const itemSortValues = [
  "updatedAtDesc",
  "descriptionAsc",
  "yearDesc",
] as const;

export const itemListQuerySchema = listQuerySchema.extend({
  authorIds: relationIdsSchema,
  genreIds: relationIdsSchema,
  libraryIds: relationIdsSchema,
  locationIds: relationIdsSchema,
  publisherIds: relationIdsSchema,
  sort: z.enum(itemSortValues).catch("updatedAtDesc").default("updatedAtDesc"),
  yearFrom: optionalYearSchema,
  yearTo: optionalYearSchema,
});

export type ItemListQuery = z.output<typeof itemListQuerySchema>;

export type ItemListEntry = {
  canEdit: boolean;
  authors: string[];
  description: string;
  coverUrl: string | null;
  googleBooksVolumeId: string | null;
  genres: string[];
  location: string | null;
  publishers: string[];
  updatedAt: string;
  uuid: string;
  year: number;
};
