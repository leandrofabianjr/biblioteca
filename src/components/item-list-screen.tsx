import Link from "next/link";
import { Plus } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ListFilters } from "@/components/ui/list-filters";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { PaginatedList } from "@/components/ui/paginated-list";
import { RelationFilter } from "@/components/ui/relation-filter";
import { ItemListCard } from "@/components/item-list-card";
import type { ListSearchParams } from "@/dto/common";
import { itemSortValues } from "@/dto/item-list";
import { getItemList } from "@/lib/item-list";

type ItemListScreenProps = {
  ownerUuid: string;
  searchParams: ListSearchParams;
};

function selectedLabels(
  options: { id: string; label: string }[],
  selectedIds: string[],
): string[] {
  return options
    .filter((option) => selectedIds.includes(option.id))
    .map((option) => option.label);
}

export async function ItemListScreen({
  ownerUuid,
  searchParams,
}: ItemListScreenProps) {
  const { filters, query, result } = await getItemList(ownerUuid, searchParams);
  const appliedFilters = [
    query.yearFrom === undefined ? undefined : `A partir de ${query.yearFrom}`,
    query.yearTo === undefined ? undefined : `Até ${query.yearTo}`,
    query.sort === "updatedAtDesc"
      ? undefined
      : query.sort === "descriptionAsc"
        ? "Descrição (A–Z)"
        : "Ano mais recente",
    ...selectedLabels(filters.libraries, query.libraryIds).map((label) => `Biblioteca: ${label}`),
    ...selectedLabels(filters.locations, query.locationIds).map(
      (label) => `Local: ${label}`,
    ),
    ...selectedLabels(filters.authors, query.authorIds).map((label) => `Autor: ${label}`),
    ...selectedLabels(filters.genres, query.genreIds).map((label) => `Gênero: ${label}`),
    ...selectedLabels(filters.publishers, query.publisherIds).map(
      (label) => `Editora: ${label}`,
    ),
  ].filter((filter): filter is string => filter !== undefined);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Acervo</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Itens</h1>
          <p className="mt-1 text-sm text-muted-foreground">Consulte e organize os itens da sua biblioteca.</p>
        </div>
        <Link className={buttonVariants()} href="/itens/novo">
          <Plus aria-hidden="true" data-icon="inline-start" />
          Cadastrar item
        </Link>
      </header>
      <ListFilters
        appliedFilters={appliedFilters}
        pathname="/itens"
        searchDefaultValue={query.search}
        searchPlaceholder="Buscar por descrição"
      >
        <RelationFilter
            id="biblioteca"
            label="Bibliotecas"
            name="biblioteca"
            options={filters.libraries}
            selectedIds={query.libraryIds}
        />
        <Field>
            <FieldLabel htmlFor="yearFrom">Ano inicial</FieldLabel>
            <Input
              defaultValue={query.yearFrom}
              id="yearFrom"
              max="9999"
              min="0"
              name="yearFrom"
              type="number"
            />
        </Field>
        <Field>
            <FieldLabel htmlFor="yearTo">Ano final</FieldLabel>
            <Input
              defaultValue={query.yearTo}
              id="yearTo"
              max="9999"
              min="0"
              name="yearTo"
              type="number"
            />
        </Field>
        <Field>
            <FieldLabel htmlFor="sort">Ordenação</FieldLabel>
            <NativeSelect defaultValue={query.sort} id="sort" name="sort">
              <NativeSelectOption value={itemSortValues[0]}>Atualização mais recente</NativeSelectOption>
              <NativeSelectOption value={itemSortValues[1]}>Descrição (A–Z)</NativeSelectOption>
              <NativeSelectOption value={itemSortValues[2]}>Ano mais recente</NativeSelectOption>
            </NativeSelect>
        </Field>
        <RelationFilter
            id="location"
            label="Localizações"
            name="location"
            options={filters.locations}
            selectedIds={query.locationIds}
        />
        <RelationFilter
            id="author"
            label="Autores"
            name="author"
            options={filters.authors}
            selectedIds={query.authorIds}
        />
        <RelationFilter
            id="genre"
            label="Gêneros"
            name="genre"
            options={filters.genres}
            selectedIds={query.genreIds}
        />
        <RelationFilter
            id="publisher"
            label="Editoras"
            name="publisher"
            options={filters.publishers}
            selectedIds={query.publisherIds}
        />
      </ListFilters>
      <PaginatedList
        emptyDescription="Altere os filtros ou cadastre o primeiro item do acervo."
        emptyTitle="Nenhum item encontrado"
        getItemKey={(entry) => entry.uuid}
        itemsClassName="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        pagination={result}
        pathname="/itens"
        renderItem={(entry) => <ItemListCard item={entry} />}
        searchParams={searchParams}
      />
    </main>
  );
}
