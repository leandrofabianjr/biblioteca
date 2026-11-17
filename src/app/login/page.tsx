import { BookOpen } from "lucide-react";

import { LoginButton } from "@/components/login-button";

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <section className="w-full max-w-sm rounded-lg border border-border bg-surface p-6 sm:p-8">
        <BookOpen aria-hidden="true" className="mb-6 size-10 text-primary" />
        <h1 className="text-2xl font-semibold tracking-tight">Biblioteca</h1>
        <p className="mt-2 text-muted">
          Organize e encontre os livros da sua coleção.
        </p>
        <div className="mt-8">
          <LoginButton />
        </div>
      </section>
    </main>
  );
}
