"use client";

import { useEffect } from "react";
import { useRollbar } from "@rollbar/react";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const rollbar = useRollbar();

  useEffect(() => {
    rollbar.error(error);
  }, [error, rollbar]);

  return <ErrorState action={<Button onClick={reset}>Tentar novamente</Button>} description="Ocorreu um erro inesperado. Tente novamente." title="Não foi possível carregar a página" />;
}
