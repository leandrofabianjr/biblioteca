import { ItemRouteEntry } from "@/components/item-route-screen";

export const instant = false;

type EditItemModalPageProps = {
  params: Promise<{ itemUuid: string }>;
};

export default function EditItemModalPage({ params }: EditItemModalPageProps) {
  return <ItemRouteEntry params={params} mode="edit" modal />;
}
