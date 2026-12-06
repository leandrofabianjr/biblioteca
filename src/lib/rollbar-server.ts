import "server-only";

import { serverInstance } from "@/rollbar";

export async function reportServerError(error: unknown, context: Record<string, unknown>) {
  if (!process.env.ROLLBAR_SERVER_TOKEN) {
    console.error("[rollbar] ROLLBAR_SERVER_TOKEN não está configurado no ambiente do servidor.");
    return;
  }

  await new Promise<void>((resolve) => {
    serverInstance.error(
      error instanceof Error ? error : new Error(String(error)),
      context,
      (transmitError) => {
        if (transmitError) {
          console.error("[rollbar] Falha ao transmitir erro:", transmitError);
        }
        resolve();
      },
    );
  });
}
