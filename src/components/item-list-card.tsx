import { MapPin, Pencil } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BookCover } from "@/components/book-cover";
import { GoogleBooksAttribution } from "@/components/google-books-attribution";
import type { ItemListEntry } from "@/dto/item-list";

function ItemListCardSection({ label, values }: { label: string; values: string[] }) {
  if (values.length === 0) return null;
  return <div className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm">{values.join(", ")}</dd></div>;
}

export function ItemListCard({ item }: { item: ItemListEntry }) {
  const updatedAt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" }).format(new Date(item.updatedAt));

  return <Card size="sm" className="h-full"><CardContent className="flex h-full flex-col gap-4">
    <div className="flex items-start gap-3">
      <BookCover key={item.coverUrl} src={item.coverUrl} />
      <div className="min-w-0 flex-1"><h2 className="break-words font-semibold leading-snug"><Link className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" href={`/itens/${item.uuid}`}>{item.description}</Link></h2><p className="mt-1 text-sm text-muted-foreground">{item.year}</p></div>
      {item.canEdit && <Link aria-label={`Editar ${item.description}`} className={buttonVariants({ size: "icon", variant: "ghost" })} href={`/itens/${item.uuid}/editar`} title={`Editar ${item.description}`}><Pencil aria-hidden="true" /></Link>}
    </div>
    <dl className="grid gap-3 sm:grid-cols-2"><ItemListCardSection label="Autores" values={item.authors} /><ItemListCardSection label="Gêneros" values={item.genres} /><ItemListCardSection label="Editoras" values={item.publishers} /></dl>
    <GoogleBooksAttribution volumeId={item.googleBooksVolumeId} />
    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t pt-3 text-xs text-muted-foreground"><span className="flex min-w-0 items-center gap-1"><MapPin aria-hidden="true" className="size-3.5 shrink-0" /><span className="break-words">{item.location || "Sem localização"}</span></span><span>Atualizado em {updatedAt}</span></div>
  </CardContent></Card>;
}
