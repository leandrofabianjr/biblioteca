import { and, asc, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { place } from "@/db/schema";
import { accessibleLibrary } from "@/lib/library-access";
import { getLibraries } from "@/lib/library-data";
import { getSession } from "@/lib/session";
import { PlaceManager } from "@/components/place-manager";

export async function PlaceScreen() {
  const session = await getSession();
  if (!session) redirect("/login");
  const [libraries, places] = await Promise.all([
    getLibraries(session.user.id),
    db.select({ id: place.uuid, libraryId: place.libraryUuid, parentId: place.parentUuid, description: place.description })
      .from(place).where(and(accessibleLibrary(place.libraryUuid, session.user.id), isNull(place.deletedAt))).orderBy(asc(place.description)),
  ]);
  return <PlaceManager libraries={libraries.map(({ id, name, ownerName, isOwner }) => ({ id, name, ownerName, isOwner }))} places={places} />;
}
