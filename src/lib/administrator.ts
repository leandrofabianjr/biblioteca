import "server-only";

import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { specialUser, user } from "@/db/schema";

export async function isAdministrator(userId: string): Promise<boolean> {
  const rows = await db.select({ id: specialUser.userUuid }).from(specialUser)
    .innerJoin(user, eq(user.id, specialUser.userUuid))
    .where(and(eq(specialUser.userUuid, userId), eq(specialUser.type, "ADM"), isNull(user.deletedAt))).limit(1);
  return rows.length > 0;
}
