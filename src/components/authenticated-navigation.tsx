import { BookOpen, UserRound } from "lucide-react";
import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";

type AuthenticatedNavigationProps = {
  userName: string;
};

export function AuthenticatedNavigation({
  userName,
}: AuthenticatedNavigationProps) {
  return (
    <nav
      aria-label="Navegação autenticada"
      className="flex min-h-16 items-center gap-2 bg-surface px-4 sm:px-6"
    >
      <div className="flex flex-1 items-center gap-2">
        <Link
          className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium text-muted outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          href="/itens"
        >
          <BookOpen aria-hidden="true" className="size-4" />
          Itens
        </Link>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Link
          aria-label={`Abrir perfil de ${userName}`}
          className="inline-flex min-h-11 items-center gap-2 rounded-md bg-secondary px-3 text-sm font-medium text-secondary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          href="/usuario"
        >
          <UserRound aria-hidden="true" className="size-4" />
          <span className="hidden sm:inline">Perfil</span>
        </Link>
        <LogoutButton />
      </div>
    </nav>
  );
}
