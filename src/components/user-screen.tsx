import { BookOpen } from "lucide-react";

import { LogoutButton } from "@/components/logout-button";

type UserScreenProps = {
  user: {
    email: string;
    id: string;
    name: string;
  };
};

export function UserScreen({ user }: UserScreenProps) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-lg bg-surface p-6 sm:p-8">
        <BookOpen aria-hidden="true" className="mb-6 size-10 text-primary" />
        <p className="text-sm font-medium text-muted">Sessão iniciada</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Olá, {user.name}
        </h1>
        <dl className="mt-8 space-y-5 text-sm">
          <div>
            <dt className="text-muted">E-mail</dt>
            <dd className="mt-1">{user.email}</dd>
          </div>
          <div>
            <dt className="text-muted">Identificador</dt>
            <dd className="mt-1 break-all font-mono text-xs">{user.id}</dd>
          </div>
        </dl>
        <LogoutButton />
      </section>
    </main>
  );
}
