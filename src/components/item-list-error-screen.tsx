"use client";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";

type ItemListErrorScreenProps = {
  reset: () => void;
};

export function ItemListErrorScreen({ reset }: ItemListErrorScreenProps) {
  return (
    <ErrorState
      action={<Button onClick={reset}>Tentar novamente</Button>}
      description="O acervo não pôde ser carregado agora."
      title="Não foi possível carregar os itens"
    />
  );
}
