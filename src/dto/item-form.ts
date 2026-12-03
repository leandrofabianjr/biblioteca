import { z } from "zod";

export const itemPayloadSchema = z.object({
  authorIds: z.array(z.uuid()),
  description: z.string().trim().min(1, "Informe a descrição.").max(255),
  genreIds: z.array(z.uuid()),
  locationUuid: z.uuid().nullable(),
  publisherIds: z.array(z.uuid()),
  year: z.number().int().min(0).max(9999),
});

export const itemFormSchema = itemPayloadSchema.extend({
  locationUuid: z.union([z.literal(""), z.uuid()]).transform((value) => value || null),
  year: z.coerce.number<string>().int().min(0).max(9999),
});

export type ItemFormInput = z.input<typeof itemFormSchema>;
export type ItemFormValues = z.output<typeof itemFormSchema>;
