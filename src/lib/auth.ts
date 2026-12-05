import "server-only";

import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";

import { db } from "@/db";
import { account, library, session, user, verification } from "@/db/schema";
import { and, eq, isNull } from "drizzle-orm";

function requiredEnvironment(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Defina ${name} para configurar a autenticação.`);
  }

  return value;
}

export const auth = betterAuth({
  baseURL: requiredEnvironment("BETTER_AUTH_URL"),
  secret: requiredEnvironment("BETTER_AUTH_SECRET"),
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { account, session, user, verification },
  }),
  databaseHooks: {
    session: {
      create: {
        before: async (nextSession) => {
          const [owner] = await db.select({ id: user.id, name: user.name }).from(user)
            .where(and(eq(user.id, nextSession.userId), isNull(user.deletedAt))).limit(1);
          if (!owner) return false;
          await db.insert(library).values({ ownerUuid: owner.id, name: `Biblioteca de ${owner.name}`, isDefault: true }).onConflictDoNothing();
        },
      },
    },
  },
  socialProviders: {
    google: {
      clientId: requiredEnvironment("GOOGLE_CLIENT_ID"),
      clientSecret: requiredEnvironment("GOOGLE_CLIENT_SECRET"),
      prompt: "select_account",
    },
  },
  account: {
    accountLinking: {
      requireLocalEmailVerified: false,
      trustedProviders: ["google"],
    },
  },
  advanced: {
    database: {
      generateId: "uuid",
    },
  },
});
