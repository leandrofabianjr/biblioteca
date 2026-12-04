import { ArrowRight, BookOpen, LibraryBig, MapPin, PenLine, Plus, Tags, UsersRound } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { DashboardTotals, DashboardUser } from "@/dto/dashboard";

export function DashboardScreen({ totals, user }: { totals: DashboardTotals; user: DashboardUser }) {
  const entries = [
    { label: "Itens", href: "/itens", total: totals.items, icon: BookOpen },
    { label: "Autores", href: "/autores", total: totals.authors, icon: UsersRound },
    { label: "Gêneros", href: "/generos", total: totals.genres, icon: Tags },
    { label: "Editoras", href: "/editoras", total: totals.publishers, icon: PenLine },
    { label: "Localizações", href: "/localizacoes", total: totals.locations, icon: MapPin },
  ];
  return <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 p-4 sm:p-6 lg:p-8">
    <header className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-secondary p-5 text-secondary-foreground sm:p-7">
      <div className="min-w-0"><p className="mb-2 text-sm font-medium">Sua biblioteca pessoal</p><h1 className="break-words text-2xl font-semibold tracking-tight sm:text-3xl">Olá, {user.name}</h1><p className="mt-2 break-all text-sm opacity-80">{user.email}</p></div>
      {/* A navegação completa evita a interceptação da rota de cadastro de outra seção. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={buttonVariants()} href="/itens/novo"><Plus aria-hidden="true" data-icon="inline-start" />Cadastrar item</a>
    </header>
    <section aria-labelledby="dashboard-summary" className="space-y-4">
      <div><h2 id="dashboard-summary" className="text-lg font-semibold">Seu acervo em números</h2><p className="mt-1 text-sm text-muted-foreground">Acesse e organize cada parte da sua coleção.</p></div>
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-5">
        {entries.map(({ href, label, total, icon: Icon }) => <Link key={href} href={href} className="group rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"><Card className="h-full transition-colors group-hover:bg-accent"><CardContent><div className="flex items-center justify-between gap-2"><span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground"><Icon aria-hidden="true" className="size-4" /></span><ArrowRight aria-hidden="true" className="size-4 text-muted-foreground transition-transform group-hover:translate-x-1" /></div><p className="mt-4 text-2xl font-semibold tabular-nums">{total.toLocaleString("pt-BR")}</p><p className="mt-1 text-sm text-muted-foreground">{label}</p></CardContent></Card></Link>)}
      </div>
    </section>
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-card p-5"><div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><LibraryBig aria-hidden="true" className="size-5" /></span><div><h2 className="font-semibold">Explore seu acervo</h2><p className="mt-1 text-sm text-muted-foreground">Encontre itens e filtre por autor, gênero, editora ou localização.</p></div></div><Link className={buttonVariants({ variant: "outline" })} href="/itens">Ver itens <ArrowRight aria-hidden="true" data-icon="inline-end" /></Link></section>
  </main>;
}
