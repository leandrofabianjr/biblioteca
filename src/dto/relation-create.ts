import { z } from "zod";

export const relationTypeSchema = z.enum(["author", "genre", "publisher", "location"]);
export type RelationType = z.infer<typeof relationTypeSchema>;

export const relationCreateSchema = z.object({
  label: z.string().trim().min(1, "Informe um nome.").max(255, "Use no máximo 255 caracteres."),
});
export type RelationCreateInput = z.input<typeof relationCreateSchema>;
