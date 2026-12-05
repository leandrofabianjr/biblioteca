import "server-only";

import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { withDatabaseTransaction } from "@/db/transaction";
import { author, genre, item, itemAuthors, itemGenres, itemPlace, itemPublishers, library, location, place, publisher } from "@/db/schema";
import { itemPayloadSchema, type ItemFormValues } from "@/dto/item-form";
import { accessibleLibrary } from "@/lib/library-access";

/** Chamado pelo ponto de entrada autenticado; valida os dados e a autorização. */
export async function saveItemFor(ownerUuid: string, input: ItemFormValues, itemUuid?: string) {
  const values = itemPayloadSchema.parse(input);
  const existingUuid = itemUuid === undefined ? undefined : z.uuid().parse(itemUuid);
  const target = existingUuid ?? crypto.randomUUID();
  await withDatabaseTransaction(async (tx) => {
    const [existing] = existingUuid ? await tx.select({ uuid: item.uuid, locationUuid: item.locationUuid, libraryUuid: item.libraryUuid }).from(item)
      .where(and(eq(item.uuid, existingUuid), eq(item.ownerUuid, ownerUuid), isNull(item.deletedAt))).for("update") : [];
    if (existingUuid && (!existing || existing.libraryUuid !== values.libraryUuid)) throw new Error("Item ou biblioteca indisponível.");

    // A revogação e a exclusão também bloqueiam a biblioteca. A verificação
    // posterior usa um snapshot novo se este bloqueio precisou aguardar.
    const [lockedLibrary] = await tx.select({ uuid: library.uuid, ownerUuid: library.ownerUuid }).from(library)
      .where(and(eq(library.uuid, values.libraryUuid), isNull(library.deletedAt))).for("update");
    if (!lockedLibrary) throw new Error("Biblioteca indisponível.");
    const [allowed] = await tx.select({ uuid: library.uuid }).from(library)
      .where(and(eq(library.uuid, values.libraryUuid), accessibleLibrary(library.uuid, ownerUuid))).limit(1);
    if (!allowed) throw new Error("Biblioteca indisponível.");

    const pendingIds = new Set<string>();
    for (const relation of values.newRelations) {
      if (pendingIds.has(relation.id)) throw new Error("Relação duplicada.");
      pendingIds.add(relation.id);
      const selected = relation.type === "author" ? values.authorIds.includes(relation.id) : relation.type === "genre" ? values.genreIds.includes(relation.id) : relation.type === "publisher" ? values.publisherIds.includes(relation.id) : values.locationUuid === relation.id;
      if (!selected) continue;
      if (relation.type === "author") await tx.insert(author).values({ uuid: relation.id, ownerUuid, name: relation.label });
      else if (relation.type === "genre") await tx.insert(genre).values({ uuid: relation.id, ownerUuid, description: relation.label });
      else if (relation.type === "publisher") await tx.insert(publisher).values({ uuid: relation.id, ownerUuid, name: relation.label });
      else {
        if (lockedLibrary.ownerUuid !== ownerUuid) throw new Error("Somente o proprietário pode criar locais.");
        await tx.insert(location).values({ uuid: relation.id, ownerUuid, description: relation.label });
        await tx.insert(place).values({ uuid: relation.id, libraryUuid: values.libraryUuid, description: relation.label });
      }
    }

    // Bloqueios em ordem estável preservam as relações durante a gravação.
    const authors = values.authorIds.length ? await tx.select({ uuid: author.uuid }).from(author)
      .where(and(inArray(author.uuid, values.authorIds), eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))).orderBy(asc(author.uuid)).for("update") : [];
    const genres = values.genreIds.length ? await tx.select({ uuid: genre.uuid }).from(genre)
      .where(and(inArray(genre.uuid, values.genreIds), eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))).orderBy(asc(genre.uuid)).for("update") : [];
    const publishers = values.publisherIds.length ? await tx.select({ uuid: publisher.uuid }).from(publisher)
      .where(and(inArray(publisher.uuid, values.publisherIds), eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))).orderBy(asc(publisher.uuid)).for("update") : [];
    const places = values.locationUuid ? await tx.select({ uuid: place.uuid }).from(place)
      .where(and(eq(place.uuid, values.locationUuid), eq(place.libraryUuid, values.libraryUuid), isNull(place.deletedAt))).for("update") : [];
    if (authors.length !== values.authorIds.length || genres.length !== values.genreIds.length || publishers.length !== values.publisherIds.length || (values.locationUuid && places.length !== 1)) {
      throw new Error("Uma das relações selecionadas não está disponível.");
    }

    const [currentPlace] = existing ? await tx.select({ uuid: itemPlace.uuid, placeUuid: itemPlace.placeUuid }).from(itemPlace)
      .where(and(eq(itemPlace.itemUuid, target), isNull(itemPlace.endedAt))).for("update") : [];
    const [currentAvailable] = currentPlace ? await tx.select({ uuid: place.uuid }).from(place)
      .where(and(eq(place.uuid, currentPlace.placeUuid), eq(place.libraryUuid, values.libraryUuid), isNull(place.deletedAt))).limit(1) : [];
    const preserveUnavailable = Boolean(existing && !values.locationUuid && ((currentPlace && !currentAvailable) || (!currentPlace && existing.locationUuid)));
    const [legacyLocation] = values.locationUuid ? await tx.select({ uuid: location.uuid }).from(location).where(eq(location.uuid, values.locationUuid)).limit(1) : [];
    const locationForWrite = preserveUnavailable ? existing!.locationUuid : legacyLocation?.uuid ?? null;
    const now = new Date().toISOString();
    if (existingUuid) {
      const updated = await tx.update(item).set({ description: values.description, year: values.year, locationUuid: locationForWrite, isbn: values.isbn, coverUrl: values.coverUrl, subtitle: values.subtitle, synopsis: values.synopsis, language: values.language, pageCount: values.pageCount, googleBooksVolumeId: values.googleBooksVolumeId, updatedAt: now })
        .where(and(eq(item.uuid, target), eq(item.ownerUuid, ownerUuid), isNull(item.deletedAt))).returning({ uuid: item.uuid });
      if (!updated.length) throw new Error("Item não encontrado.");
      // Vínculos históricos indisponíveis não são enviados ao cliente e permanecem intactos.
      await tx.delete(itemAuthors).where(and(eq(itemAuthors.itemUuid, target), inArray(itemAuthors.authorUuid, tx.select({ uuid: author.uuid }).from(author).where(and(eq(author.ownerUuid, ownerUuid), isNull(author.deletedAt))))));
      await tx.delete(itemGenres).where(and(eq(itemGenres.itemUuid, target), inArray(itemGenres.genreUuid, tx.select({ uuid: genre.uuid }).from(genre).where(and(eq(genre.ownerUuid, ownerUuid), isNull(genre.deletedAt))))));
      await tx.delete(itemPublishers).where(and(eq(itemPublishers.itemUuid, target), inArray(itemPublishers.publisherUuid, tx.select({ uuid: publisher.uuid }).from(publisher).where(and(eq(publisher.ownerUuid, ownerUuid), isNull(publisher.deletedAt))))));
    } else {
      await tx.insert(item).values({ uuid: target, ownerUuid, libraryUuid: values.libraryUuid, description: values.description, year: values.year, locationUuid: locationForWrite, isbn: values.isbn, coverUrl: values.coverUrl, subtitle: values.subtitle, synopsis: values.synopsis, language: values.language, pageCount: values.pageCount, googleBooksVolumeId: values.googleBooksVolumeId });
    }
    if (!preserveUnavailable && (currentPlace?.placeUuid ?? null) !== values.locationUuid) {
      if (currentPlace) await tx.update(itemPlace).set({ endedAt: now }).where(eq(itemPlace.uuid, currentPlace.uuid));
      if (values.locationUuid) await tx.insert(itemPlace).values({ itemUuid: target, placeUuid: values.locationUuid, libraryUuid: values.libraryUuid, startedAt: now });
    }
    if (values.authorIds.length) await tx.insert(itemAuthors).values(values.authorIds.map((authorUuid) => ({ itemUuid: target, authorUuid })));
    if (values.genreIds.length) await tx.insert(itemGenres).values(values.genreIds.map((genreUuid) => ({ itemUuid: target, genreUuid })));
    if (values.publisherIds.length) await tx.insert(itemPublishers).values(values.publisherIds.map((publisherUuid) => ({ itemUuid: target, publisherUuid })));
  });
  return { uuid: target };
}
