"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { author, genre, location, publisher } from "@/db/schema";
import { relationCreateSchema, relationTypeSchema } from "@/dto/relation-create";
import { getSession } from "@/lib/session";

export async function createRelation(type: unknown, input: unknown) {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  const relationType = relationTypeSchema.parse(type);
  const { label } = relationCreateSchema.parse(input);
  const ownerUuid = session.user.id;
  const rows = relationType === "author"
    ? await db.insert(author).values({ ownerUuid, name: label }).returning({ id: author.uuid, label: author.name })
    : relationType === "genre"
      ? await db.insert(genre).values({ ownerUuid, description: label }).returning({ id: genre.uuid, label: genre.description })
      : relationType === "publisher"
        ? await db.insert(publisher).values({ ownerUuid, name: label }).returning({ id: publisher.uuid, label: publisher.name })
        : await db.insert(location).values({ ownerUuid, description: label }).returning({ id: location.uuid, label: location.description });
  revalidatePath("/itens");
  return rows[0];
}
