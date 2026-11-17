import { ItemRouteScreen } from "@/components/item-route-screen";

type EditItemPageProps = {
  params: Promise<{ itemUuid: string }>;
};

export default async function EditItemPage({ params }: EditItemPageProps) {
  const { itemUuid } = await params;

  return <ItemRouteScreen itemUuid={itemUuid} mode="edit" />;
}
