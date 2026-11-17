import { ItemRouteScreen } from "@/components/item-route-screen";

export const instant = false;

type ItemPageProps = {
  params: Promise<{ itemUuid: string }>;
};

export default async function ItemPage({ params }: ItemPageProps) {
  const { itemUuid } = await params;

  return <ItemRouteScreen itemUuid={itemUuid} mode="view" />;
}
