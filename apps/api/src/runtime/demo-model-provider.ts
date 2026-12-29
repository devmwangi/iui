import { randomUUID } from "node:crypto";
import type {
  ModelGenerateRequest,
  ModelProvider,
  ModelStreamChunk,
} from "@iui/integration-ai-sdk";

/**
 * Deterministic local ModelProvider for offline Slice 1 verification & tests.
 * Uses the exact same ModelProvider port as live AI SDK provider adapters.
 * Swap in `createAiSdkModelProvider({ id, model })` when a provider key is configured.
 */
export function createDeterministicDemoModelProvider(): ModelProvider {
  return {
    id: "iui-demo-local",
    async *stream(request: ModelGenerateRequest): AsyncIterable<ModelStreamChunk> {
      const lastUserMessage =
        [...request.messages].reverse().find((m) => m.role === "user")?.content ?? "";
      const match = lastUserMessage.match(/ord_[A-Za-z0-9_-]+/);
      const orderId = match ? match[0] : "ord_1001";

      yield { type: "text-delta", text: `Checking order ${orderId}... ` };
      yield {
        type: "tool-call",
        toolCallId: randomUUID(),
        toolName: "lookup_order_status",
        args: { orderId },
      };
      yield { type: "finish", finishReason: "stop" };
    },
  };
}
