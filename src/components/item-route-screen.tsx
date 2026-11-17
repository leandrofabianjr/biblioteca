import { BookOpen, Pencil, Plus } from "lucide-react";

import { RoutedDialog } from "@/components/routed-dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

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

function ItemRouteContent({ mode }: ItemRouteScreenProps) {
  const { icon: Icon, unavailableDescription } = routeDetails[mode];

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

export function ItemRouteScreen({ itemUuid, mode }: ItemRouteScreenProps) {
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

export function ItemRouteModal({ itemUuid, mode }: ItemRouteScreenProps) {
  const { description, title } = routeDetails[mode];

  return (
    <RoutedDialog description={description} title={title}>
      <ItemRouteContent itemUuid={itemUuid} mode={mode} />
    </RoutedDialog>
  );
}
