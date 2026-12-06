import "server-only";

import { asc, count, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { author, genre, publisher, itemAuthors, itemGenres, itemPublishers, user } from "@/db/schema";
import type { DuplicateMergeInput } from "@/dto/duplicate-merge";
import { isAdministrator } from "@/lib/administrator";

export async function getDuplicateCandidates(actorId: string, type: DuplicateMergeInput["type"]) {
  if (!await isAdministrator(actorId)) throw new Error("Não autorizado.");
  const table = type === "author" ? author : type === "genre" ? genre : publisher;
  const label = type === "author" ? author.name : type === "genre" ? genre.description : publisher.name;
  const relation = type === "author" ? itemAuthors : type === "genre" ? itemGenres : itemPublishers;
  const relationId = type === "author" ? itemAuthors.authorUuid : type === "genre" ? itemGenres.genreUuid : itemPublishers.publisherUuid;
  return db.select({ id: table.uuid, label, creator: user.name, createdAt: table.createdAt, items: count(relation.itemUuid) })
    .from(table).leftJoin(user, eq(table.ownerUuid, user.id)).leftJoin(relation, eq(relationId, table.uuid))
    .where(isNull(table.deletedAt)).groupBy(table.uuid, label, user.name, table.createdAt).orderBy(asc(label), asc(table.uuid));
}
