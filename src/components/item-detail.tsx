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
    <DetailField label="Local" value={item.location} />
    <DetailField label="Autores" value={item.authors} />
    <DetailField label="Gêneros" value={item.genres} />
    <DetailField label="Editoras" value={item.publishers} />
    {item.isbn ? <DetailField label="ISBN" value={item.isbn} /> : null}
    {item.subtitle ? <DetailField label="Subtítulo" value={item.subtitle} /> : null}
    {item.language ? <DetailField label="Idioma" value={item.language} /> : null}
    {item.pageCount ? <DetailField label="Páginas" value={String(item.pageCount)} /> : null}
    {item.synopsis ? <div className="sm:col-span-2"><DetailField label="Sinopse" value={item.synopsis} /></div> : null}
  </dl>{item.locationHistory.length > 0 && <section className="space-y-2"><h2 className="font-semibold">Histórico de locais</h2><ul className="space-y-2">{item.locationHistory.map((entry, index) => <li key={`${entry.location}-${entry.startedAt}-${index}`} className="text-sm"><span className="font-medium">{entry.location}</span><span className="text-muted-foreground"> — {entry.startedAt ? `Entrada: ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(entry.startedAt))}` : "Data de entrada desconhecida"}{entry.endedAt ? ` · Saída: ${new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(entry.endedAt))}` : " · Local atual"}</span></li>)}</ul></section>}<GoogleBooksAttribution volumeId={item.googleBooksVolumeId} />{item.canEdit && <ItemRemoveButton id={item.uuid} modal={modal} />}</div>;
}
