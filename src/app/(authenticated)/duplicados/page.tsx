import { DuplicateScreen } from "@/components/duplicate-screen";

export default function Page({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  return <DuplicateScreen searchParams={searchParams} />;
}
