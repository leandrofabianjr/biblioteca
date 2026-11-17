import type { ReactNode } from "react";

import { AuthenticatedNavigation } from "@/components/authenticated-navigation";

type AuthenticatedShellProps = {
  children: ReactNode;
  userName: string;
};

export function AuthenticatedShell({
  children,
  userName,
}: AuthenticatedShellProps) {
  return (
    <div className="flex flex-1 flex-col">
      <AuthenticatedNavigation userName={userName} />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
