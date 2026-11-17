import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ListFilters } from "@/components/ui/list-filters";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { PaginatedList } from "@/components/ui/paginated-list";
import { ItemListCard } from "@/components/item-list-card";
import type { ListSearchParams } from "@/dto/common";
import { itemSortValues } from "@/dto/item-list";
import { getItemList } from "@/lib/item-list";

type ItemListScreenProps = {
  ownerUuid: string;
  searchParams: ListSearchParams;
};

type RelationFilterProps = {
  label: string;
  name: string;
  options: { id: string; label: string }[];
  selectedIds: string[];
};

function RelationFilter({
  label,
  name,
  options,
  selectedIds,
}: RelationFilterProps) {
  return (
    <Field>
      <FieldLabel htmlFor={name}>{label}</FieldLabel>
      <NativeSelect defaultValue={selectedIds} id={name} multiple name={name}>
        {options.map((option) => (
          <NativeSelectOption key={option.id} value={option.id}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}

export async function ItemListScreen({
  ownerUuid,
  searchParams,
}: ItemListScreenProps) {
  const { filters, query, result } = await getItemList(ownerUuid, searchParams);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 p-4 sm:p-6">
      <header>
        <p className="text-sm font-medium text-muted-foreground">Acervo</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Itens</h1>
      </header>
      <ListFilters
        pathname="/itens"
        searchDefaultValue={query.search}
        searchPlaceholder="Buscar por descrição"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
            label="Localizações"
            name="location"
            options={filters.locations}
            selectedIds={query.locationIds}
          />
          <RelationFilter
            label="Autores"
            name="author"
            options={filters.authors}
            selectedIds={query.authorIds}
          />
          <RelationFilter
            label="Gêneros"
            name="genre"
            options={filters.genres}
            selectedIds={query.genreIds}
          />
          <RelationFilter
            label="Editoras"
            name="publisher"
            options={filters.publishers}
            selectedIds={query.publisherIds}
          />
        </div>
      </ListFilters>
      <PaginatedList
        emptyDescription="Altere os filtros ou cadastre o primeiro item do acervo."
        emptyTitle="Nenhum item encontrado"
        getItemKey={(entry) => entry.uuid}
        pagination={result}
        pathname="/itens"
        renderItem={(entry) => <ItemListCard item={entry} />}
        searchParams={searchParams}
      />
    </main>
  );
}
