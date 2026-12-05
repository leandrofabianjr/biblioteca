import "server-only";

import { sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

/** Acesso é conferido em cada consulta, usando o e-mail verificado atual. */
export function accessibleLibrary(libraryId: AnyPgColumn, userId: string): SQL {
  return sql`EXISTS (
    SELECT 1 FROM "library" AS access_library
    JOIN "user" AS access_owner ON access_owner."uuid" = access_library."ownerUuid" AND access_owner."deletedAt" IS NULL
    WHERE access_library."uuid" = ${libraryId} AND access_library."deletedAt" IS NULL
      AND (access_library."ownerUuid" = ${userId} OR EXISTS (
        SELECT 1 FROM "library_share" AS access_share
        JOIN "user" AS access_user ON access_user."uuid" = ${userId}
          AND access_user."deletedAt" IS NULL AND access_user."email_verified" = true
          AND lower(btrim(access_user."email")) = lower(btrim(access_share."email"))
        WHERE access_share."libraryUuid" = access_library."uuid" AND access_share."deletedAt" IS NULL
      ))
  )`;
}
