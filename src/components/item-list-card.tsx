import { BookOpen } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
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
  return (
    <Card>
      <CardContent>
      <div className="flex items-start gap-3">
        <BookOpen aria-hidden="true" className="mt-1 size-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{item.description}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {item.year}
            {item.location ? ` · ${item.location}` : ""}
          </p>
        </div>
      </div>
      <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
        <ItemListCardSection label="Autores" values={item.authors} />
        <ItemListCardSection label="Gêneros" values={item.genres} />
        <ItemListCardSection label="Editoras" values={item.publishers} />
      </dl>
      </CardContent>
    </Card>
  );
}
