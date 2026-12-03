import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RelationListScreen } from "@/components/relation-list-screen";
import { LoadingState } from "@/components/ui/loading-state";
import type { ListSearchParams } from "@/dto/common";
import { isRelationResource } from "@/dto/relation-resource";
import { getSession } from "@/lib/session";

export const instant = false;
type PageProps = { params: Promise<{ resource: string }>; searchParams: Promise<ListSearchParams> };

export default function Page(props: PageProps) {
  return <Suspense fallback={<LoadingState label="Carregando cadastros..." />}><RelationPageContent {...props} /></Suspense>;
}

async function RelationPageContent({ params, searchParams }: PageProps) {
  const { resource } = await params;
  if (!isRelationResource(resource)) notFound();
  const session = await getSession();
  if (!session) notFound();
  return <RelationListScreen resource={resource} ownerUuid={session.user.id} searchParams={await searchParams} />;
}
