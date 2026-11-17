import { ItemRouteModal } from "@/components/item-route-screen";

export const instant = false;

type EditItemModalPageProps = {
  params: Promise<{ itemUuid: string }>;
};

export default async function EditItemModalPage({ params }: EditItemModalPageProps) {
  const { itemUuid } = await params;

  return <ItemRouteModal itemUuid={itemUuid} mode="edit" />;
}
