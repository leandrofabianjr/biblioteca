import { ItemListScreen } from "@/components/item-list-screen";
import type { ListSearchParams } from "@/dto/common";
import { getSession } from "@/lib/session";

export const instant = false;

type ItemsPageProps = {
  searchParams: Promise<ListSearchParams>;
};

export default async function ItemsPage({ searchParams }: ItemsPageProps) {
  const session = await getSession();

  if (!session) {
    return null;
  }

  return (
    <ItemListScreen ownerUuid={session.user.id} searchParams={await searchParams} />
  );
}
