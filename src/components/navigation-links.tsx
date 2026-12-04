"use client";

import { BookOpen, House, Shapes } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";

const links = [
  { href: "/inicio", label: "Início", icon: House },
  { href: "/itens", label: "Itens", icon: BookOpen },
  { href: "/autores", label: "Cadastros", icon: Shapes },
] as const;

function Links({ pathname }: { pathname?: string }) {
  const section = pathname?.split("/")[1];
  const active = section === "itens" ? "/itens" : ["autores", "generos", "editoras", "localizacoes"].includes(section ?? "") ? "/autores" : section === "inicio" ? "/inicio" : undefined;

  return <nav aria-label="Navegação principal" className="flex flex-wrap gap-1">
    {links.map(({ href, label, icon: Icon }) => <Link key={href} aria-current={active === href ? "page" : undefined} className={buttonVariants({ variant: active === href ? "secondary" : "ghost" })} href={href}><Icon aria-hidden="true" data-icon="inline-start" />{label}</Link>)}
  </nav>;
}

export function NavigationLinks() {
  return <Links pathname={usePathname()} />;
}

export function NavigationLinksFallback() {
  return <Links />;
}
