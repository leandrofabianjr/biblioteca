import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LibraryScreen } from "@/components/library-screen";
import { LoadingState } from "@/components/ui/loading-state";
import { getSession } from "@/lib/session";

async function Content() {
  const session = await getSession();
  if (!session) redirect("/login");
  return <LibraryScreen userId={session.user.id} />;
}

export default function LibrariesPage() {
  return <Suspense fallback={<LoadingState label="Carregando bibliotecas..." />}><Content /></Suspense>;
}
