import { AuthenticatedShell } from "@/components/authenticated-shell";
import { getSession } from "@/lib/session";

export const instant = false;

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    return children;
  }

  return <AuthenticatedShell userName={session.user.name}>{children}</AuthenticatedShell>;
}
