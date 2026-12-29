import { describe, expect, it } from "vitest";
import { IUI_PROTOCOL_VERSION } from "@iui/contracts";
import { InMemoryRunEventStore, RunCoordinator } from "../src/runtime/coordinator.js";
import { formatSseEvent, parseLastEventId } from "../src/runtime/sse.js";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const PROJ_ID = "22222222-2222-4222-8222-222222222222";
const CONV_ID = "33333333-3333-4333-8333-333333333333";
const RUN_ID = "44444444-4444-4444-8444-444444444444";

describe("SSE helpers", () => {
  it("formats events with sequence as SSE id", () => {
    const frame = formatSseEvent({
      protocol: IUI_PROTOCOL_VERSION,
      eventId: "55555555-5555-4555-8555-555555555555",
      organisationId: ORG_ID,
      projectId: PROJ_ID,
      conversationId: CONV_ID,
      runId: RUN_ID,
      sequence: 7,
      occurredAt: "2026-12-29T10:00:00Z",
      type: "run.completed",
      payload: { finishReason: "stop" },
    });
    expect(frame).toContain("id: 7\n");
    expect(frame).toContain("event: run.completed\n");
    expect(frame.endsWith("\n\n")).toBe(true);
  });

  it("parses valid Last-Event-ID and rejects invalid values", () => {
    expect(parseLastEventId("12")).toBe(12);
    expect(parseLastEventId(["3", "9"])).toBe(3);
    expect(parseLastEventId("-1")).toBeUndefined();
    expect(parseLastEventId("abc")).toBeUndefined();
    expect(parseLastEventId(undefined)).toBeUndefined();
  });
});

describe("RunCoordinator & InMemoryRunEventStore", () => {
  it("replays events after a sequence and deduplicates appends", async () => {
    const store = new InMemoryRunEventStore();
    const coordinator = new RunCoordinator(store);

    const base = {
      protocol: IUI_PROTOCOL_VERSION,
      organisationId: ORG_ID,
      projectId: PROJ_ID,
      conversationId: CONV_ID,
      runId: RUN_ID,
      occurredAt: "2026-12-29T10:00:00Z",
    };

    await store.append({
      ...base,
      eventId: "66666666-6666-4666-8666-666666666666",
      sequence: 0,
      type: "run.started",
      payload: { assistantVersionId: "77777777-7777-4777-8777-777777777777" },
    });
    await store.append({
      ...base,
      eventId: "66666666-6666-4666-8666-666666666666",
      sequence: 0,
      type: "run.started",
      payload: { assistantVersionId: "77777777-7777-4777-8777-777777777777" },
    });

    const controller = coordinator.registerAbortController(RUN_ID);
    const cancelled = await coordinator.cancelRun({
      organisationId: ORG_ID,
      projectId: PROJ_ID,
      conversationId: CONV_ID,
      runId: RUN_ID,
      reason: "User stopped generation",
    });

    expect(controller.signal.aborted).toBe(true);
    expect(cancelled.sequence).toBe(1);

    const replayed = await coordinator.replay(ORG_ID, RUN_ID, 0);
    expect(replayed.map((e) => e.sequence)).toEqual([1]);
    expect(replayed[0]?.type).toBe("run.cancelled");
  });
});
