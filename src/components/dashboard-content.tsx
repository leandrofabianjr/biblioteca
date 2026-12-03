import { redirect } from "next/navigation";
import { DashboardScreen } from "@/components/dashboard-screen";
import { getDashboardTotals } from "@/lib/dashboard";
import { getSession } from "@/lib/session";

export async function DashboardContent() {
  const session = await getSession();
  if (!session) redirect("/login");
  return <DashboardScreen totals={await getDashboardTotals(session.user.id)} />;
}
