import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { isAdministrator } from "@/lib/administrator";
import { getDuplicateCandidates } from "@/lib/duplicate-data";
import { DuplicateManager } from "@/components/duplicate-manager";

export async function DuplicateScreen({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const session = await getSession();
  if (!session || !await isAdministrator(session.user.id)) notFound();
  const requested = (await searchParams).tipo;
  const type = requested === "genre" || requested === "publisher" ? requested : "author";
  const candidates = await getDuplicateCandidates(session.user.id, type);
  return <DuplicateManager key={type} type={type} candidates={candidates} />;
}
