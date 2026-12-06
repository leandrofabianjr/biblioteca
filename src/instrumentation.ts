import type { Instrumentation } from "next";

import { serverInstance } from "@/rollbar";

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  serverInstance.error(error instanceof Error ? error : new Error(String(error)), {
    request: { method: request.method, path: request.path },
    context,
  });

  await new Promise<void>((resolve) => serverInstance.wait(resolve));
};
