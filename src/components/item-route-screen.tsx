import { BookOpen, Pencil, Plus } from "lucide-react";
import { notFound } from "next/navigation";
import { z } from "zod";

import { RoutedDialog } from "@/components/routed-dialog";
import { ItemForm } from "@/components/item-form";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { getItemFormData } from "@/lib/item-form-data";
import { interceptedRouteParam } from "@/lib/intercepted-route";
import { getSession } from "@/lib/session";

type ItemRouteMode = "create" | "edit" | "view";

type ItemRouteScreenProps = {
  itemUuid?: string;
  mode: ItemRouteMode;
};

const routeDetails = {
  create: {
    description: "Adicione um item e relacione seus metadados ao acervo.",
    icon: Plus,
    title: "Cadastrar item",
    unavailableDescription: "O formulário de cadastro será implementado na BIB-003.",
  },
  edit: {
    description: "Atualize os dados e relacionamentos deste item.",
    icon: Pencil,
    title: "Editar item",
    unavailableDescription: "A edição será implementada na BIB-006.",
  },
  view: {
    description: "Consulte os dados e relacionamentos deste item.",
    icon: BookOpen,
    title: "Detalhes do item",
    unavailableDescription: "A visualização será implementada na BIB-006.",
  },
} as const;

async function ItemRouteContent({ itemUuid, mode }: ItemRouteScreenProps) {
  if (itemUuid !== undefined && !z.uuid().safeParse(itemUuid).success) notFound();
  const { icon: Icon, unavailableDescription } = routeDetails[mode];

  if (mode !== "view") {
    const session = await getSession();
    const data = session ? await getItemFormData(session.user.id, itemUuid) : null;
    if (data) {
      return <ItemForm itemUuid={itemUuid} {...data} />;
    }
  }

  return (
    <Empty className="min-h-48">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Em preparação</EmptyTitle>
        <EmptyDescription>{unavailableDescription}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

export async function ItemRouteScreen({ itemUuid, mode }: ItemRouteScreenProps) {
  const { description, title } = routeDetails[mode];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 p-4 sm:p-6">
      <header>
        <p className="text-sm font-medium text-muted-foreground">Acervo</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
      </header>
      <ItemRouteContent itemUuid={itemUuid} mode={mode} />
    </main>
  );
}

export async function ItemRouteModal({ itemUuid, mode }: ItemRouteScreenProps) {
  const { description, title } = routeDetails[mode];

  return (
    <RoutedDialog description={description} title={title}>
      <ItemRouteContent itemUuid={interceptedRouteParam(itemUuid)} mode={mode} />
    </RoutedDialog>
  );
}
