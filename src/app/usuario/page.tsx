import { BookOpen } from "lucide-react";

import { getSession } from "@/lib/session";

export const instant = false;

export default async function UserPage() {
  const session = await getSession();

  if (!session) {
    return null;
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-lg border border-border bg-surface p-6 sm:p-8">
        <BookOpen aria-hidden="true" className="mb-6 size-10 text-primary" />
        <p className="text-sm font-medium text-muted">Sessão iniciada</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Olá, {session.user.name}
        </h1>
        <dl className="mt-8 divide-y divide-border border-y border-border text-sm">
          <div className="flex flex-col gap-1 py-4 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-muted">E-mail</dt>
            <dd>{session.user.email}</dd>
          </div>
          <div className="flex flex-col gap-1 py-4 sm:flex-row sm:justify-between sm:gap-4">
            <dt className="text-muted">Identificador</dt>
            <dd className="break-all font-mono text-xs">{session.user.id}</dd>
          </div>
        </dl>
      </section>
    </main>
  );
}
