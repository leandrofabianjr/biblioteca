import type { ReactNode } from "react";

import { AuthenticatedNavigation } from "@/components/authenticated-navigation";

type AuthenticatedShellProps = {
  children: ReactNode;
};

export function AuthenticatedShell({
  children,
}: AuthenticatedShellProps) {
  return (
    <div className="flex flex-1 flex-col">
      <AuthenticatedNavigation />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
