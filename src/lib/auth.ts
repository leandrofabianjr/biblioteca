import "server-only";

import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";

import { db } from "@/db";
import { account, session, user, verification } from "@/db/schema";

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
