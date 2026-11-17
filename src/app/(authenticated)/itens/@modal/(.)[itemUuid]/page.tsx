import { ItemRouteModal } from "@/components/item-route-screen";

export const instant = false;

type ItemModalPageProps = {
  params: Promise<{ itemUuid: string }>;
};

export default async function ItemModalPage({ params }: ItemModalPageProps) {
  const { itemUuid } = await params;

  return <ItemRouteModal itemUuid={itemUuid} mode="view" />;
}
