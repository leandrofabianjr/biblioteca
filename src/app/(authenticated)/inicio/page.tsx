import { Suspense } from "react";
import { DashboardContent } from "@/components/dashboard-content";
import { LoadingState } from "@/components/ui/loading-state";

export default function DashboardPage() {
  return <Suspense fallback={<LoadingState label="Carregando resumo..." />}><DashboardContent /></Suspense>;
}
