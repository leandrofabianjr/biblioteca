import { BookOpen, House, UserRound } from "lucide-react";
import Link from "next/link";

import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";

type AuthenticatedNavigationProps = {
  userName: string;
};

export function AuthenticatedNavigation({
  userName,
}: AuthenticatedNavigationProps) {
  return (
    <nav
      aria-label="Navegação autenticada"
      className="flex min-h-12 flex-wrap items-center gap-2 bg-card px-4 py-2 sm:px-6"
    >
      <div className="flex flex-1 items-center gap-2">
        <Link href="/inicio" aria-label="Início" title="Início" className={buttonVariants({ variant: "ghost", size: "icon" })}><House aria-hidden="true" /></Link>
        <Link href="/itens" className={buttonVariants({ variant: "ghost" })}>
          <BookOpen aria-hidden="true" data-icon="inline-start" />
          Itens
        </Link>
        <Link href="/autores" className={buttonVariants({ variant: "ghost" })}>Cadastros</Link>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <Link
          aria-label={`Abrir perfil de ${userName}`}
          href="/usuario"
          className={buttonVariants({ variant: "secondary" })}
        >
          <UserRound aria-hidden="true" data-icon="inline-start" />
          <span className="hidden sm:inline">Perfil</span>
        </Link>
        <LogoutButton />
      </div>
    </nav>
  );
}
