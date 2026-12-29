import { describe, expect, it } from "vitest";
import { mintEmbedSessionToken } from "../src/embeds/session.js";
import {
  RuntimeController,
  createDefaultRuntimeServices,
} from "../src/runtime/runtime.controller.js";

const SECRET = "test-embed-secret-at-least-32-bytes";

function createTestToken(capabilities: string[]) {
  return mintEmbedSessionToken(
    {
      principalId: "visitor_1",
      organisationId: "11111111-1111-4111-8111-111111111111",
      projectId: "22222222-2222-4222-8222-222222222222",
      assistantDeploymentId: "33333333-3333-4333-8333-333333333333",
      origin: "https://app.example.com",
      allowedOrigins: ["https://app.example.com"],
      capabilities,
    },
    SECRET,
  ).token;
}

describe("RuntimeController (Slice 1 end-to-end flow)", () => {
  it("runs message -> authorized tool -> UI surface -> SSE replay -> action", async () => {
    const services = createDefaultRuntimeServices(SECRET);
    const controller = new RuntimeController(services);
    const token = createTestToken(["orders:read"]);
    const auth = `Bearer ${token}`;

    const conv = controller.createConversation(auth, {
      assistantDeploymentId: "33333333-3333-4333-8333-333333333333",
    });
    const run = await controller.createRun(auth, conv.conversationId, {
      message: "Where is order ord_1001?",
      idempotencyKey: "run-idem-001",
    });

    const frames: string[] = [];
    const headers: Record<string, string> = {};
    await controller.streamEvents(auth, undefined, run.runId, {
      setHeader: (k, v) => {
        headers[k] = v;
      },
      flushHeaders: () => {},
      write: (chunk) => frames.push(chunk),
      end: () => {},
    });

    expect(headers["Content-Type"]).toContain("text/event-stream");
    expect(frames.some((f) => f.includes("event: tool.call.completed"))).toBe(true);
    expect(frames.some((f) => f.includes("event: ui.surface.created"))).toBe(true);
    expect(frames.some((f) => f.includes("event: run.completed"))).toBe(true);

    // Replay after sequence 3 should return only sequences 4, 5, 6
    const replayed: string[] = [];
    await controller.streamEvents(auth, "3", run.runId, {
      setHeader: () => {},
      flushHeaders: () => {},
      write: (chunk) => replayed.push(chunk),
      end: () => {},
    });
    expect(replayed).toHaveLength(3);

    const action = await controller.submitAction(
      auth,
      run.runId,
      "44444444-4444-4444-8444-444444444444",
      {
        actionName: "confirm",
        idempotencyKey: "act-idem-001",
        payload: { acknowledged: true },
      },
    );
    expect(action.status).toBe("accepted");
  });

  it("denies unauthenticated requests and missing tool capabilities", async () => {
    const services = createDefaultRuntimeServices(SECRET);
    const controller = new RuntimeController(services);

    expect(() =>
      controller.createConversation(undefined, {
        assistantDeploymentId: "33333333-3333-4333-8333-333333333333",
      }),
    ).toThrow();

    const noCapAuth = `Bearer ${createTestToken([])}`;
    const conv = controller.createConversation(noCapAuth, {
      assistantDeploymentId: "33333333-3333-4333-8333-333333333333",
    });
    const run = await controller.createRun(noCapAuth, conv.conversationId, {
      message: "Check order",
    });

    const frames: string[] = [];
    await controller.streamEvents(noCapAuth, undefined, run.runId, {
      setHeader: () => {},
      flushHeaders: () => {},
      write: (chunk) => frames.push(chunk),
      end: () => {},
    });
    expect(frames.some((f) => f.includes("event: tool.call.failed"))).toBe(true);
    expect(frames.some((f) => f.includes("event: ui.surface.created"))).toBe(false);
  });
});
