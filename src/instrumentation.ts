import type { Instrumentation } from "next";

let consoleCaptureInstalled = false;

function asError(args: unknown[]) {
  const error = args.find((value): value is Error => value instanceof Error);
  if (error) return error;

  const message = args
    .map((value) => {
      if (typeof value === "string") return value;
      try {
        return JSON.stringify(value);
      } catch {
        return String(value);
      }
    })
    .join(" ");

  return new Error(message || "Erro registrado no servidor");
}

export async function register() {
  // O Rollbar usado no servidor depende das APIs do Node. O Next chama esta
  // função automaticamente; quando o runtime não está explicitamente definido,
  // tratamos a instância como Node para não desativar a captura no Vercel.
  if (process.env.NEXT_RUNTIME === "edge" || consoleCaptureInstalled) return;

  consoleCaptureInstalled = true;
  const { reportServerError } = await import("@/lib/rollbar-server");
  const originalConsoleError = console.error.bind(console);

  console.error = (...args: unknown[]) => {
    originalConsoleError(...args);

    // Evita que a mensagem de diagnóstico do próprio Rollbar gere recursão.
    if (typeof args[0] === "string" && args[0].startsWith("[rollbar]")) return;

    void reportServerError(asError(args), { source: "console.error" });
  };
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { reportServerError } = await import("@/lib/rollbar-server");
  await reportServerError(error, {
    request: { method: request.method, path: request.path },
    context,
  });
};
