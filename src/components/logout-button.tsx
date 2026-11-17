"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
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
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <LogOut aria-hidden="true" className="size-4" />
        )}
        <span className="ml-2">Sair</span>
      </Button>
      {error ? <p className="text-right text-sm text-danger">{error}</p> : null}
    </div>
  );
}
