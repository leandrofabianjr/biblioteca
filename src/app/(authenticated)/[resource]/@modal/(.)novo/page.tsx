import { RelationRouteScreen } from "@/components/relation-route-screen";
export default async function Page({ params }: { params: Promise<{ resource: string }> }) {
  return <RelationRouteScreen resource={(await params).resource} modal />;
}
