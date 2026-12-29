import { describe, expect, it } from "vitest";
import { IUI_PROTOCOL_VERSION, MAX_UI_PROPS_BYTES, iuiEventSchema } from "../src/index.js";

const BASE = {
  protocol: IUI_PROTOCOL_VERSION,
  eventId: "11111111-1111-4111-8111-111111111111",
  organisationId: "22222222-2222-4222-8222-222222222222",
  projectId: "33333333-3333-4333-8333-333333333333",
  conversationId: "44444444-4444-4444-8444-444444444444",
  runId: "55555555-5555-4555-8555-555555555555",
  sequence: 0,
  occurredAt: "2026-12-29T10:30:00Z",
};

describe("iuiEventSchema", () => {
  it("accepts a valid run.started event", () => {
    const result = iuiEventSchema.safeParse({
      ...BASE,
      type: "run.started",
      payload: {
        assistantVersionId: "66666666-6666-4666-8666-666666666666",
      },
    });
    expect(result.success).toBe(true);
  });

  it("rejects an unknown protocol version", () => {
    const result = iuiEventSchema.safeParse({
      ...BASE,
      protocol: "iui/99",
      type: "run.started",
      payload: {
        assistantVersionId: "66666666-6666-4666-8666-666666666666",
      },
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative sequence numbers", () => {
    const result = iuiEventSchema.safeParse({
      ...BASE,
      sequence: -1,
      type: "run.completed",
      payload: { finishReason: "stop" },
    });
    expect(result.success).toBe(false);
  });

  it("rejects oversized ui.surface.created props", () => {
    const result = iuiEventSchema.safeParse({
      ...BASE,
      type: "ui.surface.created",
      payload: {
        surfaceId: "77777777-7777-4777-8777-777777777777",
        messageId: "88888888-8888-4888-8888-888888888888",
        catalogVersion: "1.0.0",
        componentType: "DataTable",
        props: { blob: "x".repeat(MAX_UI_PROPS_BYTES + 1) },
      },
    });
    expect(result.success).toBe(false);
  });
});
