import {
  createConversationRequestSchema,
  createRunRequestSchema,
  submitUiActionRequestSchema,
  type CreateConversationRequest,
  type CreateRunRequest,
  type IuiEvent,
  type SubmitUiActionRequest,
} from "@iui/contracts";
import { EventDeduplicator, parseSseBuffer } from "./sse-parser.js";

export interface IuiClientOptions {
  baseUrl: string;
  getSessionToken: () => Promise<string> | string;
  fetchImpl?: typeof fetch;
}

/**
 * Framework-neutral IUI runtime client.
 * Never embeds permanent API keys or provider secrets in browser code.
 */
export class IuiClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly dedup = new EventDeduplicator();

  constructor(private readonly options: IuiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async authHeaders(): Promise<Record<string, string>> {
    const token = await this.options.getSessionToken();
    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }

  async createConversation(input: CreateConversationRequest): Promise<{ conversationId: string }> {
    const body = createConversationRequestSchema.parse(input);
    const res = await this.fetchImpl(`${this.baseUrl}/v1/conversations`, {
      method: "POST",
      headers: await this.authHeaders(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      throw new Error(`Failed to create conversation (${res.status})`);
    }
    return (await res.json()) as { conversationId: string };
  }

  async createRun(conversationId: string, input: CreateRunRequest): Promise<{ runId: string }> {
    const body = createRunRequestSchema.parse(input);
    const res = await this.fetchImpl(
      `${this.baseUrl}/v1/conversations/${encodeURIComponent(conversationId)}/runs`,
      {
        method: "POST",
        headers: await this.authHeaders(),
        body: JSON.stringify(body),
      },
    );
    if (!res.ok) {
      throw new Error(`Failed to create run (${res.status})`);
    }
    return (await res.json()) as { runId: string };
  }

  async submitUiAction(
    runId: string,
    surfaceId: string,
    input: SubmitUiActionRequest,
  ): Promise<Response> {
    const body = submitUiActionRequestSchema.parse(input);
    return this.fetchImpl(
      `${this.baseUrl}/v1/runs/${encodeURIComponent(runId)}/surfaces/${encodeURIComponent(surfaceId)}/actions`,
      {
        method: "POST",
        headers: await this.authHeaders(),
        body: JSON.stringify(body),
      },
    );
  }

  async *streamRunEvents(runId: string, signal?: AbortSignal): AsyncIterable<IuiEvent> {
    const headers = await this.authHeaders();
    const lastSeq = this.dedup.lastSequence(runId);
    if (lastSeq !== undefined) {
      headers["Last-Event-ID"] = String(lastSeq);
    }

    const res = await this.fetchImpl(
      `${this.baseUrl}/v1/runs/${encodeURIComponent(runId)}/events`,
      {
        method: "GET",
        headers: {
          ...headers,
          Accept: "text/event-stream",
        },
        signal,
      },
    );
    if (!res.ok || !res.body) {
      throw new Error(`Failed to open SSE stream (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const parsed = parseSseBuffer(buffer);
      buffer = parsed.remainder;
      for (const event of parsed.events) {
        if (this.dedup.shouldProcess(event)) {
          yield event;
        }
      }
    }
  }
}
