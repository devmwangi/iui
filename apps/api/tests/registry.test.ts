import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { lookupOrderStatusTool } from "../src/tools/demo-tools.js";
import { ToolRegistry } from "../src/tools/registry.js";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const PROJ_ID = "22222222-2222-4222-8222-222222222222";

describe("ToolRegistry", () => {
  it("executes authorized demo tool and caches receipt idempotently", async () => {
    const registry = new ToolRegistry();
    registry.register(lookupOrderStatusTool);

    const first = await registry.invoke(
      "lookup_order_status",
      { orderId: "ord_1001" },
      {
        organisationId: ORG_ID,
        projectId: PROJ_ID,
        grantedCapabilities: ["orders:read"],
        allowedToolNames: ["lookup_order_status"],
        idempotencyKey: "call-001",
        hasExplicitApproval: false,
      },
    );

    expect(first.status).toBe("completed");
    expect(first.output?.status).toBe("shipped");

    const duplicate = await registry.invoke(
      "lookup_order_status",
      { orderId: "ord_1002" },
      {
        organisationId: ORG_ID,
        projectId: PROJ_ID,
        grantedCapabilities: ["orders:read"],
        allowedToolNames: ["lookup_order_status"],
        idempotencyKey: "call-001",
        hasExplicitApproval: false,
      },
    );
    expect(duplicate).toEqual(first);
  });

  it("fails closed on unregistered tools or invalid args", async () => {
    const registry = new ToolRegistry();
    registry.register(lookupOrderStatusTool);

    const unknown = await registry.invoke(
      "delete_everything",
      {},
      {
        organisationId: ORG_ID,
        projectId: PROJ_ID,
        grantedCapabilities: ["*"],
        allowedToolNames: ["delete_everything"],
        idempotencyKey: "call-002",
        hasExplicitApproval: true,
      },
    );
    expect(unknown.status).toBe("denied");

    const badArgs = await registry.invoke(
      "lookup_order_status",
      { orderId: 123 },
      {
        organisationId: ORG_ID,
        projectId: PROJ_ID,
        grantedCapabilities: ["orders:read"],
        allowedToolNames: ["lookup_order_status"],
        idempotencyKey: "call-003",
        hasExplicitApproval: false,
      },
    );
    expect(badArgs.status).toBe("failed");
    expect(badArgs.errorCode).toBe("VALIDATION_ERROR");
  });

  it("enforces timeout on slow tools", async () => {
    vi.useFakeTimers();
    const registry = new ToolRegistry();
    registry.register({
      name: "slow_tool",
      description: "Times out",
      requiredCapability: "test:run",
      requiresApproval: false,
      timeoutMs: 50,
      inputSchema: z.object({}),
      outputSchema: z.object({ ok: z.boolean() }),
      async execute() {
        await new Promise((resolve) => setTimeout(resolve, 500));
        return { ok: true };
      },
    });

    const promise = registry.invoke(
      "slow_tool",
      {},
      {
        organisationId: ORG_ID,
        projectId: PROJ_ID,
        grantedCapabilities: ["test:run"],
        allowedToolNames: ["slow_tool"],
        idempotencyKey: "call-004",
        hasExplicitApproval: false,
      },
    );

    await vi.advanceTimersByTimeAsync(60);
    const result = await promise;
    expect(result.status).toBe("failed");
    expect(result.errorCode).toBe("TOOL_TIMEOUT");
    vi.useRealTimers();
  });
});
