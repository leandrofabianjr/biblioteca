"use server";

import "server-only";

import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { withDatabaseTransaction } from "@/db/transaction";
import { author, genre, item, itemAuthors, itemGenres, itemPublishers, location, publisher } from "@/db/schema";
import { itemPayloadSchema, type ItemFormValues } from "@/dto/item-form";
import { getSession } from "@/lib/session";

export async function saveItem(input: ItemFormValues, itemUuid?: string) {
  const session = await getSession();
  if (!session) throw new Error("Não autorizado.");
  const values = itemPayloadSchema.parse(input);
  const existingUuid = itemUuid === undefined ? undefined : z.uuid().parse(itemUuid);
  const ownerUuid = session.user.id;
  const target = existingUuid ?? crypto.randomUUID();
  await withDatabaseTransaction(async (tx) => {
    const pendingIds = new Set<string>();
    for (const relation of values.newRelations) {
      if (pendingIds.has(relation.id)) throw new Error("Relação duplicada.");
      pendingIds.add(relation.id);
      const selected = relation.type === "author" ? values.authorIds.includes(relation.id) : relation.type === "genre" ? values.genreIds.includes(relation.id) : relation.type === "publisher" ? values.publisherIds.includes(relation.id) : values.locationUuid === relation.id;
      if (!selected) continue;
      if (relation.type === "author") await tx.insert(author).values({ uuid: relation.id, ownerUuid, name: relation.label });
      else if (relation.type === "genre") await tx.insert(genre).values({ uuid: relation.id, ownerUuid, description: relation.label });
      else if (relation.type === "publisher") await tx.insert(publisher).values({ uuid: relation.id, ownerUuid, name: relation.label });
      else await tx.insert(location).values({ uuid: relation.id, ownerUuid, description: relation.label });
    }
    let locationForWrite = values.locationUuid;
    if (existingUuid) {
      const [existing] = await tx.select({ uuid: item.uuid, locationUuid: item.locationUuid }).from(item)
        .where(and(eq(item.uuid, existingUuid), eq(item.ownerUuid, ownerUuid), isNull(item.deletedAt))).for("update");
      if (!existing) throw new Error("Item não encontrado.");
      if (existing.locationUuid && values.locationUuid === null) {
        const [available] = await tx.select({ uuid: location.uuid }).from(location)
          .where(and(eq(location.uuid, existing.locationUuid), eq(location.ownerUuid, ownerUuid), isNull(location.deletedAt))).limit(1);
        if (!available) locationForWrite = existing.locationUuid;
      }
    }
    // A ordem estável dos bloqueios evita deadlocks entre gravações com relações comuns.
    const authors = values.authorIds.length ? await tx.select({ uuid: author.uuid }).from(author)
      .where(and(inArray(author.uuid, values.authorIds), eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))).orderBy(asc(author.uuid)).for("update") : [];
    const genres = values.genreIds.length ? await tx.select({ uuid: genre.uuid }).from(genre)
      .where(and(inArray(genre.uuid, values.genreIds), eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))).orderBy(asc(genre.uuid)).for("update") : [];
    const publishers = values.publisherIds.length ? await tx.select({ uuid: publisher.uuid }).from(publisher)
      .where(and(inArray(publisher.uuid, values.publisherIds), eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))).orderBy(asc(publisher.uuid)).for("update") : [];
    const locations = values.locationUuid ? await tx.select({ uuid: location.uuid }).from(location)
      .where(and(eq(location.uuid, values.locationUuid), eq(location.ownerUuid, ownerUuid), isNull(location.deletedAt))).for("update") : [];
    if (authors.length !== values.authorIds.length || genres.length !== values.genreIds.length || publishers.length !== values.publisherIds.length || (values.locationUuid && locations.length !== 1)) {
      throw new Error("Uma das relações selecionadas não está disponível.");
    }
    if (existingUuid) {
      const updated = await tx.update(item).set({ description: values.description, year: values.year, locationUuid: locationForWrite, isbn: values.isbn, coverUrl: values.coverUrl, subtitle: values.subtitle, synopsis: values.synopsis, language: values.language, pageCount: values.pageCount, googleBooksVolumeId: values.googleBooksVolumeId, updatedAt: new Date().toISOString() })
        .where(and(eq(item.uuid, target), eq(item.ownerUuid, ownerUuid), isNull(item.deletedAt))).returning({ uuid: item.uuid });
      if (!updated.length) throw new Error("Item não encontrado.");
      // Vínculos históricos indisponíveis não são enviados ao cliente e permanecem intactos.
      await tx.delete(itemAuthors).where(and(eq(itemAuthors.itemUuid, target), inArray(itemAuthors.authorUuid, tx.select({ uuid: author.uuid }).from(author).where(and(eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))))));
      await tx.delete(itemGenres).where(and(eq(itemGenres.itemUuid, target), inArray(itemGenres.genreUuid, tx.select({ uuid: genre.uuid }).from(genre).where(and(eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))))));
      await tx.delete(itemPublishers).where(and(eq(itemPublishers.itemUuid, target), inArray(itemPublishers.publisherUuid, tx.select({ uuid: publisher.uuid }).from(publisher).where(and(eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))))));
    } else {
      await tx.insert(item).values({ uuid: target, ownerUuid, description: values.description, year: values.year, locationUuid: values.locationUuid, isbn: values.isbn, coverUrl: values.coverUrl, subtitle: values.subtitle, synopsis: values.synopsis, language: values.language, pageCount: values.pageCount, googleBooksVolumeId: values.googleBooksVolumeId });
    }
    if (values.authorIds.length) await tx.insert(itemAuthors).values(values.authorIds.map((authorUuid) => ({ itemUuid: target, authorUuid })));
    if (values.genreIds.length) await tx.insert(itemGenres).values(values.genreIds.map((genreUuid) => ({ itemUuid: target, genreUuid })));
    if (values.publisherIds.length) await tx.insert(itemPublishers).values(values.publisherIds.map((publisherUuid) => ({ itemUuid: target, publisherUuid })));
  });
  revalidatePath("/itens");
  for (const path of ["/autores", "/generos", "/editoras", "/localizacoes"]) revalidatePath(path);
  return { uuid: target };
}
