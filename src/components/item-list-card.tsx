import { BookOpen, Pencil } from "lucide-react";
import Link from "next/link";

import { AspectRatio } from "@/components/ui/aspect-ratio";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import type { ItemListEntry } from "@/dto/item-list";

type ItemListCardProps = {
  item: ItemListEntry;
};

type ItemListCardSectionProps = {
  label: string;
  values: string[];
};

function ItemListCardSection({ label, values }: ItemListCardSectionProps) {
  if (values.length === 0) {
    return null;
  }

  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-1">{values.join(", ")}</dd>
    </div>
  );
}

export function ItemListCard({ item }: ItemListCardProps) {
  const updatedAt = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "medium",
  }).format(new Date(item.updatedAt));

  return (
    <Card size="sm">
      <CardContent>
        <div className="flex gap-3">
          <div className="w-20 shrink-0 sm:w-24">
            <AspectRatio
              className="flex items-center justify-center rounded-md bg-muted text-muted-foreground"
              ratio={2 / 3}
            >
              <BookOpen aria-hidden="true" className="size-6" />
              <span className="sr-only">Capa indisponível</span>
            </AspectRatio>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate text-sm font-medium"><Link className="underline-offset-4 hover:underline focus-visible:underline" href={`/itens/${item.uuid}`}>{item.description}</Link></h2>
                <p className="mt-1 text-xs/relaxed text-muted-foreground">
                  {item.year}
                  {item.location ? ` · ${item.location}` : " · Sem localização"}
                </p>
              </div>
              <Link
                aria-label={`Editar ${item.description}`}
                className={buttonVariants({ size: "icon", variant: "outline" })}
                href={`/itens/${item.uuid}/editar`}
                title={`Editar ${item.description}`}
              >
                <Pencil aria-hidden="true" />
              </Link>
            </div>
            <dl className="grid gap-2 text-xs/relaxed sm:grid-cols-2">
              <ItemListCardSection label="Autores" values={item.authors} />
              <ItemListCardSection label="Gêneros" values={item.genres} />
              <ItemListCardSection label="Editoras" values={item.publishers} />
            </dl>
            <p className="text-xs/relaxed text-muted-foreground">
              Atualizado em {updatedAt}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
