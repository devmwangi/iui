import { describe, expect, it } from "vitest";
import { iuiEventSchema } from "@iui/contracts";
import { mapModelStreamToIuiEvents, type ModelStreamChunk } from "../src/index.js";

const CTX = {
  organisationId: "22222222-2222-4222-8222-222222222222",
  projectId: "33333333-3333-4333-8333-333333333333",
  conversationId: "44444444-4444-4444-8444-444444444444",
  runId: "55555555-5555-4555-8555-555555555555",
  messageId: "66666666-6666-4666-8666-666666666666",
  traceId: "trace-spike-a",
};

async function* mockChunks(chunks: ModelStreamChunk[]): AsyncIterable<ModelStreamChunk> {
  for (const chunk of chunks) {
    yield chunk;
  }
}

describe("mapModelStreamToIuiEvents", () => {
  it("maps text deltas, tool calls, and finish into valid ordered iui/1 events", async () => {
    const events = [];
    for await (const ev of mapModelStreamToIuiEvents(
      mockChunks([
        { type: "text-delta", text: "Checking " },
        { type: "text-delta", text: "order..." },
        {
          type: "tool-call",
          toolCallId: "77777777-7777-4777-8777-777777777777",
          toolName: "lookup_order",
          args: { orderId: "ord_123" },
        },
        { type: "finish", finishReason: "tool_calls" },
      ]),
      CTX,
    )) {
      const parsed = iuiEventSchema.safeParse(ev);
      expect(parsed.success).toBe(true);
      events.push(ev);
    }

    expect(events.map((e) => e.type)).toEqual([
      "message.started",
      "message.delta",
      "message.delta",
      "tool.call.started",
      "message.completed",
      "run.completed",
    ]);
    expect(events.map((e) => e.sequence)).toEqual([0, 1, 2, 3, 4, 5]);
    const completed = events[4];
    expect(completed?.type === "message.completed" && completed.payload.text).toBe(
      "Checking order...",
    );
  });

  it("maps provider errors into run.failed events", async () => {
    const events = [];
    for await (const ev of mapModelStreamToIuiEvents(
      mockChunks([{ type: "error", code: "PROVIDER_ERROR", message: "Rate limited" }]),
      { ...CTX, startSequence: 10 },
    )) {
      expect(iuiEventSchema.safeParse(ev).success).toBe(true);
      events.push(ev);
    }

    expect(events.map((e) => e.type)).toEqual(["message.started", "run.failed"]);
    expect(events.map((e) => e.sequence)).toEqual([10, 11]);
  });
});
