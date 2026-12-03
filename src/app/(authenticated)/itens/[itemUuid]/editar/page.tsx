import { ItemRouteEntry } from "@/components/item-route-screen";

export const instant = false;

type EditItemPageProps = {
  params: Promise<{ itemUuid: string }>;
};

export default function EditItemPage({ params }: EditItemPageProps) {
  return <ItemRouteEntry params={params} mode="edit" />;
}
