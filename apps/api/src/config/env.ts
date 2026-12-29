import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  DATABASE_MIGRATION_URL: z.string().min(1).optional(),
  BETTER_AUTH_SECRET: z.string().min(16),
  BETTER_AUTH_URL: z.url().default("http://localhost:4000"),
  IUI_ENCRYPTION_KEY_V1: z.string().min(1),
  IUI_EMBED_JWT_SECRET: z.string().min(16),
  STUDIO_URL: z.url().default("http://localhost:3000"),
});

export type AppEnv = z.infer<typeof envSchema>;

const INSECURE_DEFAULTS = new Set([
  "dev-only-secret-change-me-32b",
  "changeme",
  "change-me",
  "secret",
]);

export function loadEnv(source: Record<string, string | undefined> = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  const env = parsed.data;
  if (env.NODE_ENV === "production") {
    for (const key of ["BETTER_AUTH_SECRET", "IUI_EMBED_JWT_SECRET"] as const) {
      if (env[key].length < 32 || INSECURE_DEFAULTS.has(env[key])) {
        throw new Error(
          `Invalid environment configuration: ${key} must be a unique secret of at least 32 characters in production`,
        );
      }
    }
    if (INSECURE_DEFAULTS.has(env.IUI_ENCRYPTION_KEY_V1)) {
      throw new Error(
        "Invalid environment configuration: IUI_ENCRYPTION_KEY_V1 must not use a default placeholder in production",
      );
    }
  }
  return env;
}
