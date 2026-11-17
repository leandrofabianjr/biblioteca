import type { ReactNode } from "react";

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
    <section className="rounded-lg bg-surface p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-2 text-danger">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </section>
  );
}
