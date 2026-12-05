import { z } from "zod";

export const libraryNameSchema = z.object({ name: z.string().trim().min(1, "Informe o nome.").max(200, "Use até 200 caracteres.") });
export const libraryShareSchema = z.object({ email: z.string().trim().email("Informe um e-mail válido.").max(320).transform((value) => value.toLowerCase()) });
export type LibraryNameInput = z.input<typeof libraryNameSchema>;
export type LibraryShareInput = z.input<typeof libraryShareSchema>;

export type LibraryListEntry = {
  id: string;
  name: string;
  ownerName: string;
  isOwner: boolean;
  isDefault: boolean;
  shares: { id: string; email: string }[];
};
