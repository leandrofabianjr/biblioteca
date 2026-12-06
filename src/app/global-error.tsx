"use client";

import { useEffect } from "react";
import Rollbar from "rollbar";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { clientConfig } from "@/rollbar";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    const rollbar = new Rollbar(clientConfig);
    rollbar.error(error);
  }, [error]);

  return <html lang="pt-BR"><body><ErrorState action={<Button onClick={reset}>Tentar novamente</Button>} description="Ocorreu um erro inesperado. Tente novamente." title="Algo deu errado" /></body></html>;
}
