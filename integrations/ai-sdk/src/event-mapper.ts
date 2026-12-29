import { randomUUID } from "node:crypto";
import { IUI_PROTOCOL_VERSION, type IuiEvent } from "@iui/contracts";
import type { ModelStreamChunk } from "./port.js";

export interface EventMappingContext {
  organisationId: string;
  projectId: string;
  conversationId: string;
  runId: string;
  messageId: string;
  traceId?: string;
  startSequence?: number;
}

/**
 * Translates normalized ModelStreamChunks into durable iui/1 event envelopes.
 * Ensures sequence numbers are monotonically increasing within a run.
 */
export async function* mapModelStreamToIuiEvents(
  chunks: AsyncIterable<ModelStreamChunk>,
  ctx: EventMappingContext,
): AsyncIterable<IuiEvent> {
  let sequence = ctx.startSequence ?? 0;
  let accumulatedText = "";

  const base = () => ({
    protocol: IUI_PROTOCOL_VERSION,
    eventId: randomUUID(),
    organisationId: ctx.organisationId,
    projectId: ctx.projectId,
    conversationId: ctx.conversationId,
    runId: ctx.runId,
    sequence: sequence++,
    occurredAt: new Date().toISOString(),
    ...(ctx.traceId ? { traceId: ctx.traceId } : {}),
  });

  yield {
    ...base(),
    type: "message.started",
    payload: { messageId: ctx.messageId, role: "assistant" },
  };

  for await (const chunk of chunks) {
    if (chunk.type === "text-delta") {
      accumulatedText += chunk.text;
      yield {
        ...base(),
        type: "message.delta",
        payload: { messageId: ctx.messageId, text: chunk.text },
      };
    } else if (chunk.type === "tool-call") {
      yield {
        ...base(),
        type: "tool.call.started",
        payload: {
          toolCallId: chunk.toolCallId,
          toolName: chunk.toolName,
          args: chunk.args,
        },
      };
    } else if (chunk.type === "finish") {
      yield {
        ...base(),
        type: "message.completed",
        payload: { messageId: ctx.messageId, text: accumulatedText },
      };
      yield {
        ...base(),
        type: "run.completed",
        payload: { finishReason: chunk.finishReason },
      };
    } else if (chunk.type === "error") {
      yield {
        ...base(),
        type: "run.failed",
        payload: { code: chunk.code, message: chunk.message },
      };
    }
  }
}
