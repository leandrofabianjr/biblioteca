import { LibraryBig } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { NavigationLinks, NavigationLinksFallback } from "@/components/navigation-links";
import { LogoutButton } from "@/components/logout-button";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthenticatedNavigation() {
  return (
    <header className="bg-card">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-3 sm:px-6">
        <Link className="flex items-center gap-2 rounded-md font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring" href="/inicio">
          <span className="flex size-9 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><LibraryBig aria-hidden="true" className="size-5" /></span>
          <span>Biblioteca</span>
        </Link>
        <div className="order-3 w-full sm:order-0 sm:w-auto sm:flex-1">
          <Suspense fallback={<NavigationLinksFallback />}><NavigationLinks /></Suspense>
        </div>
        <div className="flex items-center gap-2"><ThemeToggle /><LogoutButton /></div>
      </div>
    </header>
  );
}
