import { RelationRouteEntry } from "@/components/relation-route-screen";
export default function Page({ params }: { params: Promise<{ resource: string }> }) {
  return <RelationRouteEntry params={params} modal />;
}
