import { z } from "zod";

export const placeInputSchema = z.object({
  libraryId: z.uuid(),
  description: z.string().trim().min(1, "Informe o nome do local.").max(255),
  parentId: z.uuid().nullable(),
});

export type PlaceInput = z.infer<typeof placeInputSchema>;

export const placeFormSchema = z.object({
  libraryId: z.uuid("Selecione uma biblioteca."),
  description: z.string().trim().min(1, "Informe o nome do local.").max(255),
  parentId: z.union([z.uuid(), z.literal("")]),
});
export type PlaceFormValues = z.infer<typeof placeFormSchema>;
