import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization } from "better-auth/plugins";
import type { IuiDatabase } from "../db/client.js";
import type { AppEnv } from "../config/env.js";

/**
 * Configures Better Auth with PostgreSQL via Drizzle and organization plugin.
 * IUI retains ownership of project isolation, assistant RBAC, embed tokens,
 * and tool capability authorization.
 */
export function createAuth(db: IuiDatabase, env: AppEnv) {
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
    }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.STUDIO_URL],
    emailAndPassword: {
      enabled: true,
    },
    plugins: [organization()],
  });
}

export type IuiAuth = ReturnType<typeof createAuth>;
