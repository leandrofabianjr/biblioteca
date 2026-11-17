import { UserScreen } from "@/components/user-screen";

import { getSession } from "@/lib/session";

export const instant = false;

export default async function UserPage() {
  const session = await getSession();

  if (!session) {
    return null;
  }

  return <UserScreen user={session.user} />;
}
