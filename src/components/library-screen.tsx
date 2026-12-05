import { getLibraries } from "@/lib/library-data";
import { LibraryManager } from "@/components/library-manager";

export async function LibraryScreen({ userId }: { userId: string }) {
  const libraries = await getLibraries(userId);
  return <LibraryManager libraries={libraries} />;
}
