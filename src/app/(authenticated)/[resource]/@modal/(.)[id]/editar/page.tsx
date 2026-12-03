import { RelationRouteScreen } from "@/components/relation-route-screen";
export default async function Page({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await params;
  return <RelationRouteScreen resource={resource} id={id} modal />;
}
