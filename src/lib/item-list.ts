import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  or,
} from "drizzle-orm";

import type { ListSearchParams, RelationOption } from "@/dto/common";
import type { ItemListEntry, ItemListQuery } from "@/dto/item-list";
import { itemListQuerySchema } from "@/dto/item-list";
import {
  author,
  genre,
  item,
  itemAuthors,
  itemGenres,
  itemPlace,
  itemPublishers,
  library,
  place,
  publisher,
} from "@/db/schema";
import { db } from "@/db";
import { accessibleLibrary } from "@/lib/library-access";
import { getLibraries } from "@/lib/library-data";
import {
  createPaginatedResult,
  getPageInRange,
  getPaginationOffset,
} from "@/lib/list-query";

type ItemFilterOptions = {
  libraries: RelationOption[];
  authors: RelationOption[];
  genres: RelationOption[];
  locations: RelationOption[];
  publishers: RelationOption[];
};

export type ItemListData = {
  filters: ItemFilterOptions;
  query: ItemListQuery;
  result: ReturnType<typeof createPaginatedResult<ItemListEntry>>;
};

function valuesFor(
  searchParams: ListSearchParams,
  key: string,
): string[] {
  const value = searchParams[key];

  if (value === undefined) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

function parseItemListQuery(searchParams: ListSearchParams): ItemListQuery {
  return itemListQuerySchema.parse({
    authorIds: valuesFor(searchParams, "author"),
    genreIds: valuesFor(searchParams, "genre"),
    libraryIds: valuesFor(searchParams, "biblioteca"),
    locationIds: valuesFor(searchParams, "location"),
    page: valuesFor(searchParams, "page")[0],
    pageSize: valuesFor(searchParams, "pageSize")[0],
    publisherIds: valuesFor(searchParams, "publisher"),
    search: valuesFor(searchParams, "search")[0],
    sort: valuesFor(searchParams, "sort")[0],
    yearFrom: valuesFor(searchParams, "yearFrom")[0],
    yearTo: valuesFor(searchParams, "yearTo")[0],
  });
}

function itemWhereConditions(ownerUuid: string, query: ItemListQuery) {
  const authorFilter = query.authorIds.length
    ? inArray(
        item.uuid,
        db
          .select({ itemUuid: itemAuthors.itemUuid })
          .from(itemAuthors)
          .innerJoin(item, eq(itemAuthors.itemUuid, item.uuid))
          .innerJoin(author, eq(itemAuthors.authorUuid, author.uuid))
          .where(
            and(
              inArray(author.uuid, query.authorIds),
              eq(author.ownerUuid, item.ownerUuid),
              isNull(author.deletedAt),
            ),
          ),
      )
    : undefined;
  const genreFilter = query.genreIds.length
    ? inArray(
        item.uuid,
        db
          .select({ itemUuid: itemGenres.itemUuid })
          .from(itemGenres)
          .innerJoin(item, eq(itemGenres.itemUuid, item.uuid))
          .innerJoin(genre, eq(itemGenres.genreUuid, genre.uuid))
          .where(
            and(
              inArray(genre.uuid, query.genreIds),
              eq(genre.ownerUuid, item.ownerUuid),
              isNull(genre.deletedAt),
            ),
          ),
      )
    : undefined;
  const publisherFilter = query.publisherIds.length
    ? inArray(
        item.uuid,
        db
          .select({ itemUuid: itemPublishers.itemUuid })
          .from(itemPublishers)
          .innerJoin(item, eq(itemPublishers.itemUuid, item.uuid))
          .innerJoin(publisher, eq(itemPublishers.publisherUuid, publisher.uuid))
          .where(
            and(
              inArray(publisher.uuid, query.publisherIds),
              eq(publisher.ownerUuid, item.ownerUuid),
              isNull(publisher.deletedAt),
            ),
          ),
      )
    : undefined;

  return and(
    accessibleLibrary(item.libraryUuid, ownerUuid),
    isNull(item.deletedAt),
    query.libraryIds.length ? inArray(item.libraryUuid, query.libraryIds) : undefined,
    query.search ? ilike(item.description, `%${query.search}%`) : undefined,
    query.yearFrom === undefined ? undefined : gte(item.year, query.yearFrom),
    query.yearTo === undefined ? undefined : lte(item.year, query.yearTo),
    query.locationIds.length
      ? inArray(
          item.uuid,
          db
            .select({ uuid: itemPlace.itemUuid })
            .from(itemPlace)
            .innerJoin(place, and(eq(itemPlace.placeUuid, place.uuid), eq(itemPlace.libraryUuid, place.libraryUuid)))
            .where(
              and(
                inArray(place.uuid, query.locationIds),
                accessibleLibrary(place.libraryUuid, ownerUuid),
                isNull(place.deletedAt),
                isNull(itemPlace.endedAt),
              ),
            ),
        )
      : undefined,
    authorFilter,
    genreFilter,
    publisherFilter,
  );
}

function itemOrder(query: ItemListQuery) {
  switch (query.sort) {
    case "descriptionAsc":
      return [asc(item.description), desc(item.uuid)];
    case "yearDesc":
      return [desc(item.year), desc(item.uuid)];
    default:
      return [desc(item.updatedAt), desc(item.uuid)];
  }
}

async function getItemFilterOptions(ownerUuid: string): Promise<ItemFilterOptions> {
  const [authors, genres, locations, publishers, accessibleLibraries] = await Promise.all([
    db
      .select({ id: author.uuid, label: author.name })
      .from(author)
      .where(and(isNull(author.deletedAt), or(eq(author.ownerUuid, ownerUuid), exists(
        db.select({ id: itemAuthors.itemUuid }).from(itemAuthors)
          .innerJoin(item, eq(itemAuthors.itemUuid, item.uuid))
          .where(and(eq(itemAuthors.authorUuid, author.uuid), eq(author.ownerUuid, item.ownerUuid), isNull(item.deletedAt), accessibleLibrary(item.libraryUuid, ownerUuid))),
      ))))
      .orderBy(asc(author.name)),
    db
      .select({ id: genre.uuid, label: genre.description })
      .from(genre)
      .where(and(isNull(genre.deletedAt), or(eq(genre.ownerUuid, ownerUuid), exists(
        db.select({ id: itemGenres.itemUuid }).from(itemGenres)
          .innerJoin(item, eq(itemGenres.itemUuid, item.uuid))
          .where(and(eq(itemGenres.genreUuid, genre.uuid), eq(genre.ownerUuid, item.ownerUuid), isNull(item.deletedAt), accessibleLibrary(item.libraryUuid, ownerUuid))),
      ))))
      .orderBy(asc(genre.description)),
    db
      .select({ id: place.uuid, label: place.description })
      .from(place)
      .innerJoin(library, eq(place.libraryUuid, library.uuid))
      .where(and(accessibleLibrary(place.libraryUuid, ownerUuid), isNull(place.deletedAt)))
      .orderBy(asc(place.description)),
    db
      .select({ id: publisher.uuid, label: publisher.name })
      .from(publisher)
      .where(and(isNull(publisher.deletedAt), or(eq(publisher.ownerUuid, ownerUuid), exists(
        db.select({ id: itemPublishers.itemUuid }).from(itemPublishers)
          .innerJoin(item, eq(itemPublishers.itemUuid, item.uuid))
          .where(and(eq(itemPublishers.publisherUuid, publisher.uuid), eq(publisher.ownerUuid, item.ownerUuid), isNull(item.deletedAt), accessibleLibrary(item.libraryUuid, ownerUuid))),
      ))))
      .orderBy(asc(publisher.name)),
    getLibraries(ownerUuid),
  ]);

  return { authors, genres, locations, publishers, libraries: accessibleLibraries.map((entry) => ({ id: entry.id, label: `${entry.name} — ${entry.isOwner ? "Sua biblioteca" : entry.ownerName}` })) };
}

export async function getItemList(
  ownerUuid: string,
  searchParams: ListSearchParams,
): Promise<ItemListData> {
  const query = parseItemListQuery(searchParams);
  const where = itemWhereConditions(ownerUuid, query);
  const [totalRows, filters] = await Promise.all([
    db.select({ total: count() }).from(item).where(where),
    getItemFilterOptions(ownerUuid),
  ]);
  const total = totalRows[0]?.total ?? 0;
  const page = getPageInRange(query.page, total, query.pageSize);
  const pageQuery = { ...query, page };
  const rows = await db
    .select({
      description: item.description,
      ownerUuid: item.ownerUuid,
      coverUrl: item.coverUrl,
      googleBooksVolumeId: item.googleBooksVolumeId,
      location: place.description,
      updatedAt: item.updatedAt,
      uuid: item.uuid,
      year: item.year,
    })
    .from(item)
    .leftJoin(
      itemPlace,
      and(
        eq(itemPlace.itemUuid, item.uuid),
        isNull(itemPlace.endedAt),
      ),
    )
    .leftJoin(place, and(eq(itemPlace.placeUuid, place.uuid), eq(place.libraryUuid, item.libraryUuid), isNull(place.deletedAt)))
    .where(where)
    .orderBy(...itemOrder(query))
    .limit(query.pageSize)
    .offset(getPaginationOffset(pageQuery));
  const itemUuids = rows.map((row) => row.uuid);
  const [authors, genres, publishers] = itemUuids.length
    ? await Promise.all([
        db
          .select({ itemUuid: itemAuthors.itemUuid, label: author.name })
          .from(itemAuthors)
          .innerJoin(item, eq(itemAuthors.itemUuid, item.uuid))
          .innerJoin(author, eq(itemAuthors.authorUuid, author.uuid))
          .where(
            and(
              inArray(itemAuthors.itemUuid, itemUuids),
              eq(author.ownerUuid, item.ownerUuid),
              accessibleLibrary(item.libraryUuid, ownerUuid),
              isNull(item.deletedAt),
              isNull(author.deletedAt),
            ),
          )
          .orderBy(asc(author.name)),
        db
          .select({ itemUuid: itemGenres.itemUuid, label: genre.description })
          .from(itemGenres)
          .innerJoin(item, eq(itemGenres.itemUuid, item.uuid))
          .innerJoin(genre, eq(itemGenres.genreUuid, genre.uuid))
          .where(
            and(
              inArray(itemGenres.itemUuid, itemUuids),
              eq(genre.ownerUuid, item.ownerUuid),
              accessibleLibrary(item.libraryUuid, ownerUuid),
              isNull(item.deletedAt),
              isNull(genre.deletedAt),
            ),
          )
          .orderBy(asc(genre.description)),
        db
          .select({ itemUuid: itemPublishers.itemUuid, label: publisher.name })
          .from(itemPublishers)
          .innerJoin(item, eq(itemPublishers.itemUuid, item.uuid))
          .innerJoin(publisher, eq(itemPublishers.publisherUuid, publisher.uuid))
          .where(
            and(
              inArray(itemPublishers.itemUuid, itemUuids),
              eq(publisher.ownerUuid, item.ownerUuid),
              accessibleLibrary(item.libraryUuid, ownerUuid),
              isNull(item.deletedAt),
              isNull(publisher.deletedAt),
            ),
          )
          .orderBy(asc(publisher.name)),
      ])
    : [[], [], []];

  const relationLabels = (relations: { itemUuid: string; label: string }[]) => {
    const labelsByItem = new Map<string, string[]>();

    for (const relation of relations) {
      const labels = labelsByItem.get(relation.itemUuid) ?? [];
      labels.push(relation.label);
      labelsByItem.set(relation.itemUuid, labels);
    }

    return labelsByItem;
  };
  const authorsByItem = relationLabels(authors);
  const genresByItem = relationLabels(genres);
  const publishersByItem = relationLabels(publishers);
  const entries = rows.map((row) => ({
    canEdit: row.ownerUuid === ownerUuid,
    authors: authorsByItem.get(row.uuid) ?? [],
    description: row.description,
    coverUrl: row.coverUrl,
    googleBooksVolumeId: row.googleBooksVolumeId,
    genres: genresByItem.get(row.uuid) ?? [],
    location: row.location,
    publishers: publishersByItem.get(row.uuid) ?? [],
    updatedAt: row.updatedAt,
    uuid: row.uuid,
    year: row.year,
  }));

  return {
    filters,
    query: pageQuery,
    result: createPaginatedResult(entries, total, pageQuery),
  };
}
