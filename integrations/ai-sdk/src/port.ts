/**
 * IUI-owned ModelProvider port.
 * No Vercel AI SDK or vendor-specific types may appear in this file.
 */

export interface ModelMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ModelGenerateRequest {
  messages: ModelMessage[];
  system?: string;
  maxOutputTokens?: number;
  abortSignal?: AbortSignal;
}

export type ModelStreamChunk =
  | { type: "text-delta"; text: string }
  | { type: "tool-call"; toolCallId: string; toolName: string; args: Record<string, unknown> }
  | { type: "finish"; finishReason: "stop" | "tool_calls" | "length" | "other" }
  | { type: "error"; code: string; message: string };

export interface ModelProvider {
  readonly id: string;
  stream(request: ModelGenerateRequest): AsyncIterable<ModelStreamChunk>;
}
