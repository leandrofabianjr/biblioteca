import { Spinner } from "@/components/ui/spinner";

type LoadingStateProps = {
  label?: string;
  variant?: "page" | "inline";
};

export function LoadingState({ label = "Carregando...", variant = "page" }: LoadingStateProps) {
  return (
    <div
      aria-live="polite"
      className={variant === "page" ? "flex min-h-[45vh] w-full flex-1 items-center justify-center p-6" : "flex min-h-40 w-full items-center justify-center py-6"}
      role="status"
    >
      <div className="flex flex-col items-center gap-3 text-center motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300">
        <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
          <Spinner aria-hidden="true" className="size-5 motion-reduce:animate-none" />
        </span>
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}
