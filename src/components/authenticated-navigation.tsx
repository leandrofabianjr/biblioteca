import { BookOpen, UserRound } from "lucide-react";
import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

type AuthenticatedNavigationProps = {
  userName: string;
};

export function AuthenticatedNavigation({
  userName,
}: AuthenticatedNavigationProps) {
  return (
    <nav
      aria-label="Navegação autenticada"
      className="flex min-h-12 items-center gap-2 bg-card px-4 sm:px-6"
    >
      <div className="flex flex-1 items-center gap-2">
        <Button
          nativeButton={false}
          render={<Link href="/itens" />}
          variant="ghost"
        >
          <BookOpen aria-hidden="true" data-icon="inline-start" />
          Itens
        </Button>
        <Button nativeButton={false} render={<Link href="/autores" />} variant="ghost">Cadastros</Button>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Button
          aria-label={`Abrir perfil de ${userName}`}
          nativeButton={false}
          render={<Link href="/usuario" />}
          variant="secondary"
        >
          <UserRound aria-hidden="true" data-icon="inline-start" />
          <span className="hidden sm:inline">Perfil</span>
        </Button>
        <LogoutButton />
      </div>
    </nav>
  );
}
