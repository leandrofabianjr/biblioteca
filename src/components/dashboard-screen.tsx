import Link from "next/link";
import { Plus } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { DashboardTotals, DashboardUser } from "@/dto/dashboard";

export function DashboardScreen({ totals, user }: { totals: DashboardTotals; user: DashboardUser }) {
  const entries = [
    { label: "Itens", href: "/itens", total: totals.items },
    { label: "Autores", href: "/autores", total: totals.authors },
    { label: "Gêneros", href: "/generos", total: totals.genres },
    { label: "Editoras", href: "/editoras", total: totals.publishers },
    { label: "Localizações", href: "/localizacoes", total: totals.locations },
  ];
  return <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 p-4 sm:p-6">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0"><h1 className="break-words text-2xl font-semibold">Olá, {user.name}</h1><p className="mt-1 break-all text-muted-foreground">{user.email}</p><p className="mt-2 text-muted-foreground">Resumo do seu acervo</p></div>
      {/* A navegação completa evita a interceptação da rota de cadastro de outra seção. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={buttonVariants()} href="/itens/novo"><Plus aria-hidden="true" data-icon="inline-start" />Cadastrar item</a>
    </header>
    <section aria-label="Totais do acervo" className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 lg:grid-cols-5">
      {entries.map(({ href, label, total }) => <Card key={href}><CardContent><Link href={href} className="block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"><span className="text-sm text-muted-foreground">{label}</span><span className="mt-2 block text-2xl font-semibold tabular-nums">{total.toLocaleString("pt-BR")}</span></Link></CardContent></Card>)}
    </section>
  </main>;
}
