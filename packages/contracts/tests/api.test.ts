import { describe, expect, it } from "vitest";
import {
  apiErrorEnvelopeSchema,
  createRunRequestSchema,
  submitUiActionRequestSchema,
} from "../src/index.js";

describe("api DTO schemas", () => {
  it("accepts a valid createRunRequestSchema payload", () => {
    const result = createRunRequestSchema.safeParse({
      message: "Check order #123",
      idempotencyKey: "run:req-001",
    });
    expect(result.success).toBe(true);
  });

  it("requires idempotencyKey on submitUiActionRequestSchema", () => {
    const result = submitUiActionRequestSchema.safeParse({
      actionName: "confirm_order",
      payload: { orderId: "123" },
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid idempotency keys", () => {
    const result = submitUiActionRequestSchema.safeParse({
      actionName: "confirm_order",
      idempotencyKey: "bad key with spaces!",
      payload: {},
    });
    expect(result.success).toBe(false);
  });

  it("accepts a canonical apiErrorEnvelopeSchema", () => {
    const result = apiErrorEnvelopeSchema.safeParse({
      code: "TENANT_MISMATCH",
      message: "Resource does not belong to active organisation",
      requestId: "req_abc123",
    });
    expect(result.success).toBe(true);
  });
});
