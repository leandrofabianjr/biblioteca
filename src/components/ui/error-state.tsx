import type { ReactNode } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

type ErrorStateProps = {
  action?: ReactNode;
  description: string;
  title?: string;
};

export function ErrorState({
  action,
  description,
  title = "Não foi possível carregar os dados",
}: ErrorStateProps) {
  return (
    <Alert variant="destructive">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
      {action ? <div className="mt-3">{action}</div> : null}
    </Alert>
  );
}
