"use client";

import { LogIn, LoaderCircle } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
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
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <LogIn aria-hidden="true" className="size-4" />
        )}
        <span className="ml-2">Continuar com Google</span>
      </Button>
      {error ? <p className="text-center text-sm text-danger">{error}</p> : null}
    </div>
  );
}
