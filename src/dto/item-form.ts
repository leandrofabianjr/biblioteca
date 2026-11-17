import { z } from "zod";

export const itemFormSchema = z.object({
  authorIds: z.array(z.uuid()).default([]),
  description: z.string().trim().min(1, "Informe a descrição.").max(255),
  genreIds: z.array(z.uuid()).default([]),
  locationUuid: z.union([z.literal(""), z.uuid()]).transform((value) => value || null),
  publisherIds: z.array(z.uuid()).default([]),
  year: z.coerce.number().int().min(0).max(9999),
});

export type ItemFormValues = z.output<typeof itemFormSchema>;
