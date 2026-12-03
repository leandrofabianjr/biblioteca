import { notFound } from "next/navigation";
import { z } from "zod";
import { RelationForm } from "@/components/relation-form";
import { RoutedDialog } from "@/components/routed-dialog";
import { isRelationResource, relationResources } from "@/dto/relation-resource";
import { getRelation } from "@/lib/relation-data";
import { getSession } from "@/lib/session";

export async function RelationRouteScreen({ resource, id, modal = false }: { resource: string; id?: string; modal?: boolean }) {
  if (!isRelationResource(resource) || (id && !z.uuid().safeParse(id).success)) notFound();
  const session = await getSession();
  if (!session) notFound();
  const config = relationResources[resource];
  const existing = id ? await getRelation(config.type, session.user.id, id) : undefined;
  if (id && !existing) notFound();
  const title = `${id ? "Editar" : "Cadastrar"} ${config.singular}`;
  const description = `Informe o nome para ${config.singular}.`;
  const form = <RelationForm type={config.type} pathname={`/${resource}`} id={id} label={existing?.label} modal={modal} />;
  if (modal) return <RoutedDialog title={title} description={description}>{form}</RoutedDialog>;
  return <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6"><header><h1 className="text-2xl font-semibold">{title}</h1><p className="text-muted-foreground">{description}</p></header>{form}</main>;
}
