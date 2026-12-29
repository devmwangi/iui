import { describe, expect, it } from "vitest";
import { loadEnv } from "../src/config/env.js";

describe("loadEnv", () => {
  it("fails fast when required secrets are missing", () => {
    expect(() => loadEnv({})).toThrow(/Invalid environment configuration/);
  });

  it("parses valid minimal environment", () => {
    const env = loadEnv({
      DATABASE_URL: "postgresql://iui_app:pass@localhost:5432/iui",
      BETTER_AUTH_SECRET: "1234567890abcdef",
      IUI_ENCRYPTION_KEY_V1: "base64-placeholder",
      IUI_EMBED_JWT_SECRET: "abcdef1234567890",
    });
    expect(env.PORT).toBe(4000);
    expect(env.NODE_ENV).toBe("development");
  });
});
