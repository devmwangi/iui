import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { OPENUI_DEMO_PROGRAMS } from "@/lib/openui-programs";

export interface GenerativeMessage {
  role: "user" | "assistant";
  content: string;
}

export interface GenerativeUiRequest {
  prompt: string;
  history: GenerativeMessage[];
}

export interface GenerativeUiStreamResult {
  summary: string;
  stream: ReadableStream<Uint8Array>;
}

/**
 * IUI Studio server-side port for streaming declarative UI programs.
 * Keeps vendor HTTP/auth/SSE details out of Next.js route handlers.
 */
export interface GenerativeUiProvider {
  readonly id: string;
  stream(request: GenerativeUiRequest): Promise<GenerativeUiStreamResult>;
}

const DEFAULT_SYSTEM_PROMPT = `You are an AI assistant that responds ONLY using valid OpenUI Lang 1.0 declarative UI code.
Rules:
1. Output ONLY openui-lang statements, one per line. No markdown fences, no prose outside the code.
2. Define \`root = Col([...])\` or \`root = Card([...])\` as the entry point.
3. Every variable (except root) must be referenced by another variable.
4. Arguments are POSITIONAL (never key: value).
5. Use \`$var = default\` for interactive state (sliders, tabs, inputs, toggles, quizzes).
6. There is NO Mermaid or SVG component. For diagrams/architecture, build layered visual diagrams using nested Box, Row, Col, Card, Badge, Divider, and Icon("arrow-right" / "arrow-down").`;

function loadEnvValue(name: string): string | undefined {
  const fromProcess = process.env[name]?.trim();
  if (fromProcess) {
    return fromProcess;
  }
  const candidates = [
    resolve(/*turbopackIgnore: true*/ process.cwd(), ".env"),
    resolve(/*turbopackIgnore: true*/ process.cwd(), "../../.env"),
  ];
  for (const filePath of candidates) {
    if (!existsSync(/*turbopackIgnore: true*/ filePath)) {
      continue;
    }
    const content = readFileSync(/*turbopackIgnore: true*/ filePath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }
      const eq = trimmed.indexOf("=");
      if (eq === -1) {
        continue;
      }
      if (trimmed.slice(0, eq).trim() === name) {
        return trimmed
          .slice(eq + 1)
          .trim()
          .replace(/^["']|["']$/g, "");
      }
    }
  }
  return undefined;
}

function getSystemPrompt(): string {
  const promptPath = resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    "../../references/open-intelligent-ui/src/generated/system-prompt.txt",
  );
  const base = existsSync(/*turbopackIgnore: true*/ promptPath)
    ? readFileSync(/*turbopackIgnore: true*/ promptPath, "utf8")
    : DEFAULT_SYSTEM_PROMPT;
  return `${base}

## Important rules for IUI Studio
- Do NOT output markdown code fences (\`\`\`). Output pure openui-lang only.
- There is NO Mermaid or SVG component. When asked for diagrams, flowcharts, or system architecture, build crisp visual layered diagrams using nested Box, Row, Col, Card, Badge, Divider, and Icon("arrow-right" / "arrow-down") nodes.
- Never leave any variable unreferenced. Every declared identifier (except root and $vars) must be used in root or its descendants.`;
}

function selectFallbackProgram(prompt: string): { summary: string; program: string } {
  const lower = prompt.toLowerCase();
  if (lower.includes("analytic") || lower.includes("traffic") || lower.includes("dashboard")) {
    return {
      summary: "Streaming web analytics dashboard (local fallback).",
      program: OPENUI_DEMO_PROGRAMS.find((p) => p.id === "web-analytics")!.code,
    };
  }
  if (lower.includes("saving") || lower.includes("retire") || lower.includes("invest")) {
    return {
      summary: "Streaming retirement savings calculator (local fallback).",
      program: OPENUI_DEMO_PROGRAMS.find((p) => p.id === "savings-calculator")!.code,
    };
  }
  if (lower.includes("bill") || lower.includes("split") || lower.includes("check")) {
    return {
      summary: "Streaming bill splitter (local fallback).",
      program: OPENUI_DEMO_PROGRAMS.find((p) => p.id === "bill-splitter")!.code,
    };
  }
  if (lower.includes("gdp") || lower.includes("econom")) {
    return {
      summary: "Streaming GDP explorer (local fallback).",
      program: OPENUI_DEMO_PROGRAMS.find((p) => p.id === "gdp-explorer")!.code,
    };
  }

  const orderId = prompt.match(/ord_[A-Za-z0-9_-]+/)?.[0] ?? "ord_1001";
  const processing = orderId === "ord_1002";
  return {
    summary: `Authorized lookup_order_status for ${orderId} (local fallback).`,
    program: `root = Card([head, Text("${processing ? "Packed at warehouse — awaiting carrier pickup." : "In transit — expected arrival tomorrow."}", "sm", "muted"), Divider(), Row([Text("Order ID", "xs", "muted"), Spacer(), Text("${orderId}", "xs", null, "semibold")], 2), Row([Button("Acknowledge", @Set($acked, true), $acked ? "soft" : "solid", null, "sm", $acked ? "check" : null)], 2), $acked ? Text("Acknowledged — recorded in runtime.", "xs", "success") : null], null, 3, 5)
$acked = false
head = Row([Title("Order ${orderId}", "md"), Spacer(), Badge("${processing ? "processing" : "shipped"}", "${processing ? "warning" : "success"}")], 2)`,
  };
}

function createFallbackProvider(reason?: string): GenerativeUiProvider {
  const encoder = new TextEncoder();
  return {
    id: "iui-local-fallback",
    async stream(request) {
      const { summary, program } = selectFallbackProgram(request.prompt);
      const lines = program.split("\n");
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          for (const line of lines) {
            controller.enqueue(encoder.encode(`${line}\n`));
            await new Promise((resolve) => setTimeout(resolve, 40));
          }
          controller.close();
        },
      });
      return {
        summary: reason ? `${reason} — ${summary}` : summary,
        stream,
      };
    },
  };
}

function createGeminiProvider(apiKey: string, model: string): GenerativeUiProvider {
  const encoder = new TextEncoder();
  return {
    id: `gemini:${model}`,
    async stream(request) {
      const upstream = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            stream: true,
            temperature: 0.4,
            messages: [
              { role: "system", content: getSystemPrompt() },
              ...request.history,
              { role: "user", content: request.prompt },
            ],
          }),
        },
      );

      if (!upstream.ok || !upstream.body) {
        return createFallbackProvider(`Gemini HTTP ${upstream.status}`).stream(request);
      }

      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          let sseBuffer = "";
          let firstChunk = true;
          try {
            while (true) {
              const { value, done } = await reader.read();
              if (done) {
                break;
              }
              sseBuffer += decoder.decode(value, { stream: true });
              const lines = sseBuffer.split("\n");
              sseBuffer = lines.pop() ?? "";
              for (const rawLine of lines) {
                const line = rawLine.trim();
                if (!line.startsWith("data:")) {
                  continue;
                }
                const data = line.slice(5).trim();
                if (!data || data === "[DONE]") {
                  continue;
                }
                try {
                  const parsed = JSON.parse(data) as {
                    choices?: Array<{ delta?: { content?: string } }>;
                  };
                  let content = parsed.choices?.[0]?.delta?.content ?? "";
                  if (!content) {
                    continue;
                  }
                  if (firstChunk) {
                    content = content
                      .replace(/^```(?:openui|openui-lang|text)?\s*\n?/i, "")
                      .replace(/\n?```\s*$/i, "");
                    firstChunk = false;
                  }
                  controller.enqueue(encoder.encode(content));
                } catch {
                  // Ignore partial SSE JSON chunks
                }
              }
            }
          } finally {
            controller.close();
          }
        },
      });

      return {
        summary: `Streaming live from Gemini (${model}) into OpenUI Renderer`,
        stream,
      };
    },
  };
}

export function resolveGenerativeUiProvider(): GenerativeUiProvider {
  const apiKey =
    loadEnvValue("GEMINI_API_KEY") ??
    loadEnvValue("GOOGLE_API_KEY") ??
    loadEnvValue("GOOGLE_GENERATIVE_AI_API_KEY");
  if (!apiKey) {
    return createFallbackProvider();
  }
  const model = loadEnvValue("GEMINI_MODEL") ?? "gemini-2.5-flash";
  return createGeminiProvider(apiKey, model);
}
