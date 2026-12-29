import { describe, expect, it } from "vitest";
import { IUI_PROTOCOL_VERSION } from "@iui/contracts";
import { EventDeduplicator, parseSseBuffer } from "../src/index.js";

const SAMPLE_EVENT = {
  protocol: IUI_PROTOCOL_VERSION,
  eventId: "11111111-1111-4111-8111-111111111111",
  organisationId: "22222222-2222-4222-8222-222222222222",
  projectId: "33333333-3333-4333-8333-333333333333",
  conversationId: "44444444-4444-4444-8444-444444444444",
  runId: "55555555-5555-4555-8555-555555555555",
  sequence: 2,
  occurredAt: "2026-12-29T10:00:00Z",
  type: "run.completed" as const,
  payload: { finishReason: "stop" as const },
};

describe("parseSseBuffer", () => {
  it("parses complete SSE events and preserves incomplete remainder", () => {
    const raw =
      `: heartbeat\n\n` +
      `id: 2\nevent: run.completed\ndata: ${JSON.stringify(SAMPLE_EVENT)}\n\n` +
      `id: 3\nevent: message.delta\ndata: {"partial":`;

    const result = parseSseBuffer(raw);
    expect(result.events).toHaveLength(1);
    expect(result.events[0]?.sequence).toBe(2);
    expect(result.remainder).toContain('{"partial":');
  });

  it("ignores invalid JSON frames safely", () => {
    const result = parseSseBuffer(`id: 1\ndata: {bad json}\n\n`);
    expect(result.events).toHaveLength(0);
  });
});

describe("EventDeduplicator", () => {
  it("tracks last sequence and drops duplicate replays", () => {
    const dedup = new EventDeduplicator();
    expect(dedup.shouldProcess(SAMPLE_EVENT)).toBe(true);
    expect(dedup.shouldProcess(SAMPLE_EVENT)).toBe(false);
    expect(dedup.lastSequence(SAMPLE_EVENT.runId)).toBe(2);
  });
});
