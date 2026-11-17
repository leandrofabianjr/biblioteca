import { BookOpen } from "lucide-react";

import { LoginButton } from "@/components/login-button";
import { Card, CardContent } from "@/components/ui/card";

export function LoginScreen() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <CardContent>
        <BookOpen aria-hidden="true" className="mb-6 size-10 text-primary" />
        <h1 className="text-2xl font-semibold tracking-tight">Biblioteca</h1>
        <p className="mt-2 text-muted-foreground">
          Organize e encontre os livros da sua coleção.
        </p>
        <div className="mt-8">
          <LoginButton />
        </div>
        </CardContent>
      </Card>
    </main>
  );
}
