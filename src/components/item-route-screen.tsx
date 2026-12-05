import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";

import { RoutedDialog } from "@/components/routed-dialog";
import { ItemDetail } from "@/components/item-detail";
import { ItemForm } from "@/components/item-form";
import { LoadingState } from "@/components/ui/loading-state";
import { getItemDetail } from "@/lib/item-detail";
import { getItemFormData } from "@/lib/item-form-data";
import { interceptedRouteParam } from "@/lib/intercepted-route";
import { getSession } from "@/lib/session";

type ItemRouteMode = "create" | "edit" | "view";

type ItemRouteScreenProps = {
  itemUuid?: string;
  mode: ItemRouteMode;
};

type ItemRouteEntryProps = {
  params: Promise<{ itemUuid: string }>;
  mode: "edit" | "view";
  modal?: boolean;
};

export function ItemRouteEntry({ params, mode, modal = false }: ItemRouteEntryProps) {
  const loading = <LoadingState label="Carregando item..." variant={modal ? "inline" : "page"} />;
  return <Suspense fallback={modal ? <RoutedDialog title="Carregando item" description="Aguarde enquanto preparamos os dados.">{loading}</RoutedDialog> : loading}><ItemRouteParamsContent params={params} mode={mode} modal={modal} /></Suspense>;
}

async function ItemRouteParamsContent({ params, mode, modal }: ItemRouteEntryProps) {
  const { itemUuid } = await params;
  if (modal && mode === "view" && interceptedRouteParam(itemUuid) === "novo") {
    return <ItemRouteModal mode="create" />;
  }
  return modal ? <ItemRouteModal itemUuid={itemUuid} mode={mode} /> : <ItemRouteScreen itemUuid={itemUuid} mode={mode} />;
}

const routeDetails = {
  create: {
    description: "Adicione um item e relacione seus metadados ao acervo.",
    title: "Cadastrar item",
  },
  edit: {
    description: "Atualize os dados e relacionamentos deste item.",
    title: "Editar item",
  },
  view: {
    description: "Consulte os dados e relacionamentos deste item.",
    title: "Detalhes do item",
  },
} as const;

async function ItemRouteContent({ itemUuid, mode, modal = false }: ItemRouteScreenProps & { modal?: boolean }) {
  if (itemUuid !== undefined && !z.uuid().safeParse(itemUuid).success) notFound();
  const session = await getSession();
  if (!session) notFound();
  if (mode === "view") {
    if (!itemUuid) notFound();
    const item = await getItemDetail(session.user.id, itemUuid);
    if (!item) notFound();
    return <ItemDetail item={item} modal={modal} />;
  }
  const data = await getItemFormData(session.user.id, itemUuid);
  if (!data) notFound();
  return <ItemForm itemUuid={itemUuid} modal={modal} {...data} />;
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
      <Suspense fallback={<LoadingState label="Carregando item..." variant="inline" />}><ItemRouteContent itemUuid={itemUuid} mode={mode} /></Suspense>
    </main>
  );
}

export async function ItemRouteModal({ itemUuid, mode }: ItemRouteScreenProps) {
  const { description, title } = routeDetails[mode];

  return (
    <RoutedDialog description={description} title={title}>
      <Suspense fallback={<LoadingState label="Carregando item..." variant="inline" />}><ItemRouteContent itemUuid={interceptedRouteParam(itemUuid)} mode={mode} modal /></Suspense>
    </RoutedDialog>
  );
}
