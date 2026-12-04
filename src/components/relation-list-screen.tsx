import Link from "next/link";
import { RelationRemoveButton } from "@/components/relation-remove-button";
import { Button } from "@/components/ui/button";
import { ListFilters } from "@/components/ui/list-filters";
import { PaginatedList } from "@/components/ui/paginated-list";
import type { ListSearchParams } from "@/dto/common";
import { relationResources, type RelationResource } from "@/dto/relation-resource";
import { getRelationList } from "@/lib/relation-data";

export async function RelationListScreen({ resource, ownerUuid, searchParams }: { resource: RelationResource; ownerUuid: string; searchParams: ListSearchParams }) {
  const config = relationResources[resource];
  const pathname = `/${resource}`;
  const { query, result } = await getRelationList(config.type, ownerUuid, searchParams);
  return <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6">
    <nav aria-label="Cadastros" className="flex flex-wrap gap-2">{Object.entries(relationResources).map(([path, item]) => <Button key={path} nativeButton={false} variant={path === resource ? "secondary" : "ghost"} render={<Link aria-current={path === resource ? "page" : undefined} href={`/${path}`} />}>{item.plural}</Button>)}</nav>
    <header className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-2xl font-semibold">{config.plural}</h1><Button nativeButton={false} render={<Link href={`${pathname}/novo`} />}>Cadastrar {config.singular}</Button></header>
    <ListFilters pathname={pathname} searchDefaultValue={query.search} searchPlaceholder={`Buscar ${config.singular}`} />
    <PaginatedList emptyTitle="Nenhum registro encontrado" emptyDescription="Altere a busca ou cadastre um registro." getItemKey={(entry) => entry.id} itemsClassName="space-y-2" pagination={result} pathname={pathname} searchParams={searchParams} renderItem={(entry) => <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-card p-4"><span className="min-w-0 break-words">{entry.label}</span><div className="flex gap-2"><Button nativeButton={false} variant="outline" render={<Link href={`${pathname}/${entry.id}/editar`} />}>Editar</Button><RelationRemoveButton type={config.type} id={entry.id} label={entry.label} /></div></div>} />
  </main>;
}
