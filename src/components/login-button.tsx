"use client";

import { LogIn } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

export function LoginButton() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signInWithGoogle() {
    setError(null);
    setIsLoading(true);

    try {
      await authClient.signIn.social({
        provider: "google",
        callbackURL: "/",
      });
    } catch {
      setError("Não foi possível iniciar o login. Tente novamente.");
      setIsLoading(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <Button disabled={isLoading} onClick={signInWithGoogle}>
        {isLoading ? (
          <Spinner aria-hidden="true" />
        ) : (
          <LogIn aria-hidden="true" className="size-4" />
        )}
        <span>Continuar com Google</span>
      </Button>
      {error ? <p className="text-center text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
