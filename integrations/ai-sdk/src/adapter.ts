import { streamText, type LanguageModel } from "ai";
import type { ModelGenerateRequest, ModelProvider, ModelStreamChunk } from "./port.js";

function normalizeFinishReason(reason: string): "stop" | "tool_calls" | "length" | "other" {
  switch (reason) {
    case "stop":
      return "stop";
    case "tool-calls":
      return "tool_calls";
    case "length":
      return "length";
    default:
      return "other";
  }
}

function toRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export interface AiSdkProviderOptions {
  id: string;
  model: LanguageModel;
}

/**
 * Wraps a Vercel AI SDK LanguageModel behind the IUI ModelProvider port.
 */
export function createAiSdkModelProvider(options: AiSdkProviderOptions): ModelProvider {
  return {
    id: options.id,
    async *stream(request: ModelGenerateRequest): AsyncIterable<ModelStreamChunk> {
      try {
        const result = streamText({
          model: options.model,
          system: request.system,
          messages: request.messages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          maxOutputTokens: request.maxOutputTokens,
          abortSignal: request.abortSignal,
        });

        for await (const part of result.fullStream) {
          if (part.type === "text-delta") {
            yield { type: "text-delta", text: part.text };
          } else if (part.type === "tool-call") {
            yield {
              type: "tool-call",
              toolCallId: part.toolCallId,
              toolName: part.toolName,
              args: toRecord(part.input),
            };
          } else if (part.type === "finish") {
            yield {
              type: "finish",
              finishReason: normalizeFinishReason(part.finishReason),
            };
          } else if (part.type === "error") {
            yield {
              type: "error",
              code: "PROVIDER_ERROR",
              message: part.error instanceof Error ? part.error.message : "Unknown provider error",
            };
          }
        }
      } catch (err) {
        if (request.abortSignal?.aborted) {
          return;
        }
        yield {
          type: "error",
          code: "PROVIDER_ERROR",
          message: err instanceof Error ? err.message : "Stream execution failed",
        };
      }
    },
  };
}
