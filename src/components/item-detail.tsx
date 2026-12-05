import type { ItemDetail as ItemDetailData } from "@/dto/item-detail";
import { BookCover } from "@/components/book-cover";
import { GoogleBooksAttribution } from "@/components/google-books-attribution";
import { ItemRemoveButton } from "@/components/item-remove-button";

function DetailField({ label, value }: { label: string; value: string | string[] | null }) {
  const text = Array.isArray(value) ? value.join(", ") : value;
  return <div className="min-w-0 space-y-1"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="break-words">{text || "Não informado"}</dd></div>;
}

export function ItemDetail({ item, modal = false }: { item: ItemDetailData; modal?: boolean }) {
  return <div className="space-y-5"><BookCover key={item.coverUrl} src={item.coverUrl} /><dl className="grid gap-5 sm:grid-cols-2">
    <div className="sm:col-span-2"><DetailField label="Descrição" value={item.description} /></div>
    <DetailField label="Ano" value={String(item.year)} />
    <DetailField label="Localização" value={item.location} />
    <DetailField label="Autores" value={item.authors} />
    <DetailField label="Gêneros" value={item.genres} />
    <DetailField label="Editoras" value={item.publishers} />
    {item.isbn ? <DetailField label="ISBN" value={item.isbn} /> : null}
    {item.subtitle ? <DetailField label="Subtítulo" value={item.subtitle} /> : null}
    {item.language ? <DetailField label="Idioma" value={item.language} /> : null}
    {item.pageCount ? <DetailField label="Páginas" value={String(item.pageCount)} /> : null}
    {item.synopsis ? <div className="sm:col-span-2"><DetailField label="Sinopse" value={item.synopsis} /></div> : null}
  </dl><GoogleBooksAttribution volumeId={item.googleBooksVolumeId} />{item.canEdit && <ItemRemoveButton id={item.uuid} modal={modal} />}</div>;
}
