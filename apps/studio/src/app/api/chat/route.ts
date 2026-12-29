import {
  resolveGenerativeUiProvider,
  type GenerativeMessage,
} from "@/lib/server/generative-provider";
import { tryRecordRunInApi } from "@/lib/server/runtime-bridge";

/**
 * Thin HTTP transport route delegating to IUI's GenerativeUiProvider port.
 * Zero vendor SDK or HTTP client details live in this route handler.
 */
export async function POST(req: Request): Promise<Response> {
  let prompt = "";
  let history: GenerativeMessage[] = [];

  try {
    const body = (await req.json()) as {
      prompt?: unknown;
      history?: Array<{ role?: string; content?: string }>;
    };
    prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (Array.isArray(body.history)) {
      history = body.history
        .filter(
          (m): m is GenerativeMessage =>
            (m.role === "user" || m.role === "assistant") && typeof m.content === "string",
        )
        .slice(-6);
    }
  } catch {
    return new Response("Invalid JSON body", { status: 400 });
  }

  if (!prompt) {
    return new Response("prompt is required", { status: 400 });
  }

  const [trace, result] = await Promise.all([
    tryRecordRunInApi({ prompt }),
    resolveGenerativeUiProvider().stream({ prompt, history }),
  ]);
  const encoder = new TextEncoder();

  const bodyStream = new ReadableStream<Uint8Array>({
    async start(controller) {
      controller.enqueue(
        encoder.encode(
          `${JSON.stringify({
            summary: result.summary,
            runId: trace.runId,
            runtimeSource: trace.source,
          })}\n`,
        ),
      );
      const reader = result.stream.getReader();
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) {
            break;
          }
          controller.enqueue(value);
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(bodyStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
