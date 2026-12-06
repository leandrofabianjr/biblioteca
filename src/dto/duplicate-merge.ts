import { z } from "zod";

export const duplicateMergeSchema = z.object({
  type: z.enum(["author", "genre", "publisher"]),
  keepId: z.uuid(),
  removeIds: z.array(z.uuid()).min(1).max(50),
}).superRefine((value, context) => {
  if (new Set(value.removeIds).size !== value.removeIds.length || value.removeIds.includes(value.keepId)) {
    context.addIssue({ code: "custom", path: ["removeIds"], message: "Selecione cadastros distintos." });
  }
});
export type DuplicateMergeInput = z.infer<typeof duplicateMergeSchema>;
