import type { ItemDetail as ItemDetailData } from "@/dto/item-detail";

function DetailField({ label, value }: { label: string; value: string | string[] | null }) {
  const text = Array.isArray(value) ? value.join(", ") : value;
  return <div className="min-w-0 space-y-1"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="break-words">{text || "Não informado"}</dd></div>;
}

export function ItemDetail({ item }: { item: ItemDetailData }) {
  return <dl className="grid gap-5 sm:grid-cols-2">
    <div className="sm:col-span-2"><DetailField label="Descrição" value={item.description} /></div>
    <DetailField label="Ano" value={String(item.year)} />
    <DetailField label="Localização" value={item.location} />
    <DetailField label="Autores" value={item.authors} />
    <DetailField label="Gêneros" value={item.genres} />
    <DetailField label="Editoras" value={item.publishers} />
  </dl>;
}
