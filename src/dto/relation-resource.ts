import type { RelationType } from "@/dto/relation-create";

export const relationResources = {
  autores: { type: "author", singular: "autor", plural: "Autores" },
  generos: { type: "genre", singular: "gênero", plural: "Gêneros" },
  editoras: { type: "publisher", singular: "editora", plural: "Editoras" },
  localizacoes: { type: "location", singular: "localização", plural: "Localizações" },
} satisfies Record<string, { type: RelationType; singular: string; plural: string }>;

export type RelationResource = keyof typeof relationResources;
export function isRelationResource(value: string): value is RelationResource {
  return Object.hasOwn(relationResources, value);
}
