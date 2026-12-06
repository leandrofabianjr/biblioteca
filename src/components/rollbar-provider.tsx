"use client";

import { Provider as RollbarProvider } from "@rollbar/react";

import { clientConfig } from "@/rollbar";

export function AppRollbarProvider({ children }: { children: React.ReactNode }) {
  return <RollbarProvider config={clientConfig}>{children}</RollbarProvider>;
}
