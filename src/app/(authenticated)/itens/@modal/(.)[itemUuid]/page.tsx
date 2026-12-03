import { ItemRouteEntry } from "@/components/item-route-screen";

export const instant = false;

type ItemModalPageProps = {
  params: Promise<{ itemUuid: string }>;
};

export default function ItemModalPage({ params }: ItemModalPageProps) {
  return <ItemRouteEntry params={params} mode="view" modal />;
}
