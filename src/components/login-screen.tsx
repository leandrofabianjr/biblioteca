import { BookOpen } from "lucide-react";

import { LoginButton } from "@/components/login-button";
import { Card, CardContent } from "@/components/ui/card";

export function LoginScreen() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardContent>
        <span className="mb-6 flex size-14 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground"><BookOpen aria-hidden="true" className="size-7" /></span>
        <h1 className="text-2xl font-semibold tracking-tight">Biblioteca</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Seu espaço para organizar e encontrar os itens da sua coleção.
        </p>
        <div className="mt-8">
          <LoginButton />
        </div>
        </CardContent>
      </Card>
    </main>
  );
}
