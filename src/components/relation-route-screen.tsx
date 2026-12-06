import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { RelationForm } from "@/components/relation-form";
import { RoutedDialog } from "@/components/routed-dialog";
import { LoadingState } from "@/components/ui/loading-state";
import { isRelationResource, relationResources } from "@/dto/relation-resource";
import type { RelationType } from "@/dto/relation-create";
import { getRelation } from "@/lib/relation-data";
import { interceptedRouteParam } from "@/lib/intercepted-route";
import { getSession } from "@/lib/session";
import { isAdministrator } from "@/lib/administrator";

type RelationRouteParams = { resource: string; id?: string };

export function RelationRouteEntry({ params, modal = false }: { params: Promise<RelationRouteParams>; modal?: boolean }) {
  const loading = <LoadingState label="Carregando formulário..." variant={modal ? "inline" : "page"} />;
  return <Suspense fallback={modal ? <RoutedDialog title="Carregando formulário" description="Aguarde enquanto preparamos os dados.">{loading}</RoutedDialog> : loading}><RelationRouteParamsContent params={params} modal={modal} /></Suspense>;
}

async function RelationRouteParamsContent({ params, modal }: { params: Promise<RelationRouteParams>; modal: boolean }) {
  const { resource, id } = await params;
  const routeId = modal ? interceptedRouteParam(id) : id;
  return <RelationRouteScreen resource={resource} id={routeId} modal={modal} />;
}

export function RelationRouteScreen({ resource, id, modal = false }: { resource: string; id?: string; modal?: boolean }) {
  if (!isRelationResource(resource) || (id && !z.uuid().safeParse(id).success)) notFound();
  const config = relationResources[resource];
  const title = `${id ? "Editar" : "Cadastrar"} ${config.singular}`;
  const description = `Informe o nome para ${config.singular}.`;
  const form = <Suspense fallback={<LoadingState label="Carregando formulário..." variant="inline" />}><RelationRouteForm type={config.type} resource={resource} id={id} modal={modal} /></Suspense>;
  if (modal) return <RoutedDialog title={title} description={description}>{form}</RoutedDialog>;
  return <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6"><header><h1 className="text-2xl font-semibold">{title}</h1><p className="text-muted-foreground">{description}</p></header>{form}</main>;
}

async function RelationRouteForm({ type, resource, id, modal }: { type: RelationType; resource: string; id?: string; modal: boolean }) {
  const session = await getSession();
  if (!session) notFound();
  if (id && type !== "location" && !await isAdministrator(session.user.id)) notFound();
  const existing = id ? await getRelation(type, session.user.id, id) : undefined;
  if (id && !existing) notFound();
  return <RelationForm type={type} pathname={`/${resource}`} id={id} label={existing?.label} modal={modal} />;
}
