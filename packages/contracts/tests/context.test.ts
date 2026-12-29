import { describe, expect, it } from "vitest";
import { MAX_CONTEXT_ENTRIES, hostContextSchema, safeUrlSchema } from "../src/index.js";

describe("hostContextSchema", () => {
  it("accepts allowlisted context fields", () => {
    const result = hostContextSchema.safeParse({
      route: "/orders/123",
      resourceType: "order",
      resourceId: "ord_123",
      locale: "en-US",
      attributes: { currency: "USD", isVip: true, items: 3 },
    });
    expect(result.success).toBe(true);
  });

  it("rejects unknown authorization-like fields", () => {
    const result = hostContextSchema.safeParse({
      route: "/orders/123",
      organisationId: "22222222-2222-4222-8222-222222222222",
      roles: ["admin"],
    });
    expect(result.success).toBe(false);
  });

  it("rejects too many attributes", () => {
    const attributes: Record<string, string> = {};
    for (let i = 0; i <= MAX_CONTEXT_ENTRIES; i += 1) {
      attributes[`k${i}`] = "v";
    }
    const result = hostContextSchema.safeParse({ attributes });
    expect(result.success).toBe(false);
  });
});

describe("safeUrlSchema", () => {
  it("allows https and http URLs", () => {
    expect(safeUrlSchema.safeParse("https://example.com/path").success).toBe(true);
    expect(safeUrlSchema.safeParse("http://localhost:3000").success).toBe(true);
  });

  it("rejects javascript and data URLs", () => {
    expect(safeUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(safeUrlSchema.safeParse("data:text/html,<script>alert(1)</script>").success).toBe(false);
  });
});
