import { ItemRouteEntry } from "@/components/item-route-screen";

export const instant = false;

type ItemPageProps = {
  params: Promise<{ itemUuid: string }>;
};

export default function ItemPage({ params }: ItemPageProps) {
  return <ItemRouteEntry params={params} mode="view" />;
}
