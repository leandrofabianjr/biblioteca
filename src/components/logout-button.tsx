"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setError(null);
    setIsLoading(true);

    const { error: signOutError } = await authClient.signOut();

    if (signOutError) {
      setError("Não foi possível encerrar a sessão. Tente novamente.");
      setIsLoading(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-2">
      <Button disabled={isLoading} onClick={signOut} variant="secondary">
        {isLoading ? (
          <Spinner aria-hidden="true" />
        ) : (
          <LogOut aria-hidden="true" className="size-4" />
        )}
        <span>Sair</span>
      </Button>
      {error ? <p className="text-right text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
