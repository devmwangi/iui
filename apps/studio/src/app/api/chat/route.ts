import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { OPENUI_DEMO_PROGRAMS } from "@/lib/openui-programs";

const DEFAULT_SYSTEM_PROMPT = `You are an AI assistant that responds ONLY using valid OpenUI Lang 1.0 declarative UI code.
Rules:
1. Output ONLY openui-lang statements, one per line. No markdown fences, no prose outside the code.
2. Define \`root = Col([...])\` or \`root = Card([...])\` as the entry point.
3. Every variable (except root) must be referenced by another variable.
4. Arguments are POSITIONAL (never key: value).
5. Use \`$var = default\` for interactive state (sliders, tabs, inputs, toggles, quizzes).
6. Available components: Col, Row, Box, Grid, Card, Carousel, Popover, Divider, Spacer, Title, Text, Caption, Label, Badge, Link, List, ListItem, Markdown, Quote, Code, Math, Button, IconButton, Pressable, Input, TextArea, Select, SegmentedControl, Slider, Checkbox, RadioGroup, DatePicker, Timer, Form, Icon, Table, Chart, Flashcard, Celebration.
7. Functions: @Set, @Reset, @Toggle, @Append, @Remove, @Update, @Each, @Filter, @Sum, @Avg, @Count, @Min, @Max, @Range, @Round, @Format, @FormatDate, @Today, @AddDays, @Clamp, @Pow, @Sqrt, @Abs, @Percent, @Allocate, @MixColor, @Plural, @Includes, @First, @Last, @Join.`;

function loadEnvValue(name: string): string | undefined {
  const fromProcess = process.env[name]?.trim();
  if (fromProcess) {
    return fromProcess;
  }

  // Also check monorepo root .env so contributors only maintain one local .env file.
  const candidates = [resolve(process.cwd(), ".env"), resolve(process.cwd(), "../../.env")];
  for (const filePath of candidates) {
    if (!existsSync(filePath)) {
      continue;
    }
    const content = readFileSync(filePath, "utf8");
    for (const line of content.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }
      const eq = trimmed.indexOf("=");
      if (eq === -1) {
        continue;
      }
      const key = trimmed.slice(0, eq).trim();
      if (key === name) {
        return trimmed
          .slice(eq + 1)
          .trim()
          .replace(/^["']|["']$/g, "");
      }
    }
  }
  return undefined;
}

function getGeminiApiKey(): string | undefined {
  return (
    loadEnvValue("GEMINI_API_KEY") ??
    loadEnvValue("GOOGLE_API_KEY") ??
    loadEnvValue("GOOGLE_GENERATIVE_AI_API_KEY")
  );
}

function getSystemPrompt(): string {
  const promptPath = resolve(
    process.cwd(),
    "../../references/open-intelligent-ui/src/generated/system-prompt.txt",
  );
  const base = existsSync(promptPath) ? readFileSync(promptPath, "utf8") : DEFAULT_SYSTEM_PROMPT;
  return `${base}

## Important rules for IUI Studio
- Do NOT output markdown code fences (\`\`\`). Output pure openui-lang only.
- There is NO Mermaid or SVG component. When asked for diagrams, flowcharts, or system architecture, build crisp visual layered diagrams using nested Box, Row, Col, Card, Badge, Divider, and Icon("arrow-right" / "arrow-down") nodes.
- Never leave any variable unreferenced. Every declared identifier (except root and $vars) must be used in root or its descendants.`;
}

function selectFallbackProgram(prompt: string): { summary: string; program: string } {
  const lower = prompt.toLowerCase();

  if (lower.includes("analytic") || lower.includes("traffic") || lower.includes("dashboard")) {
    const demo = OPENUI_DEMO_PROGRAMS.find((p) => p.id === "web-analytics")!;
    return {
      summary:
        "Streaming web analytics dashboard (add GEMINI_API_KEY in .env for live AI generation).",
      program: demo.code,
    };
  }
  if (lower.includes("saving") || lower.includes("retire") || lower.includes("invest")) {
    const demo = OPENUI_DEMO_PROGRAMS.find((p) => p.id === "savings-calculator")!;
    return {
      summary:
        "Streaming retirement savings calculator (add GEMINI_API_KEY in .env for live AI generation).",
      program: demo.code,
    };
  }
  if (lower.includes("bill") || lower.includes("split") || lower.includes("check")) {
    const demo = OPENUI_DEMO_PROGRAMS.find((p) => p.id === "bill-splitter")!;
    return {
      summary: "Streaming bill splitter (add GEMINI_API_KEY in .env for live AI generation).",
      program: demo.code,
    };
  }
  if (lower.includes("gdp") || lower.includes("econom")) {
    const demo = OPENUI_DEMO_PROGRAMS.find((p) => p.id === "gdp-explorer")!;
    return {
      summary: "Streaming GDP explorer (add GEMINI_API_KEY in .env for live AI generation).",
      program: demo.code,
    };
  }

  const orderMatch = prompt.match(/ord_[A-Za-z0-9_-]+/);
  const orderId = orderMatch ? orderMatch[0] : "ord_1001";
  const processing = orderId === "ord_1002";

  return {
    summary: `Authorized lookup_order_status for ${orderId} (set GEMINI_API_KEY in .env for live Gemini generation).`,
    program: `root = Card([head, Text("${processing ? "Packed at warehouse — awaiting carrier pickup." : "In transit — expected arrival tomorrow."}", "sm", "muted"), Divider(), Row([Text("Order ID", "xs", "muted"), Spacer(), Text("${orderId}", "xs", null, "semibold")], 2), Row([Button("Acknowledge", @Set($acked, true), $acked ? "soft" : "solid", null, "sm", $acked ? "check" : null)], 2), $acked ? Text("Acknowledged — recorded in runtime.", "xs", "success") : null], null, 3, 5)
$acked = false
head = Row([Title("Order ${orderId}", "md"), Spacer(), Badge("${processing ? "processing" : "shipped"}", "${processing ? "warning" : "success"}")], 2)`,
  };
}

function stripFenceLine(text: string): string {
  return text.replace(/^```(?:openui|openui-lang|text)?\s*\n?/i, "").replace(/\n?```\s*$/i, "");
}

/**
 * Streams OpenUI Lang 1.0 programs from Gemini AI Studio (when GEMINI_API_KEY is set)
 * or falls back cleanly to local interactive demo programs.
 * Provider keys never leave the server.
 */
export async function POST(req: Request): Promise<Response> {
  let prompt = "";
  let history: Array<{ role: "user" | "assistant"; content: string }> = [];
  try {
    const body = (await req.json()) as {
      prompt?: unknown;
      history?: Array<{ role?: string; content?: string }>;
    };
    prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (Array.isArray(body.history)) {
      history = body.history
        .filter(
          (m): m is { role: "user" | "assistant"; content: string } =>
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

  const apiKey = getGeminiApiKey();
  const encoder = new TextEncoder();

  if (!apiKey) {
    const { summary, program } = selectFallbackProgram(prompt);
    const lines = program.split("\n");
    const stream = new ReadableStream({
      async start(controller) {
        controller.enqueue(encoder.encode(`${JSON.stringify({ summary })}\n`));
        for (const line of lines) {
          controller.enqueue(encoder.encode(`${line}\n`));
          await new Promise((resolve) => setTimeout(resolve, 40));
        }
        controller.close();
      },
    });
    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  }

  const model = loadEnvValue("GEMINI_MODEL") ?? "gemini-2.5-flash";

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
          ...history,
          { role: "user", content: prompt },
        ],
      }),
    },
  );

  if (!upstream.ok || !upstream.body) {
    const { summary, program } = selectFallbackProgram(prompt);
    const fallbackStream = new ReadableStream({
      start(controller) {
        controller.enqueue(
          encoder.encode(
            `${JSON.stringify({
              summary: `Gemini returned HTTP ${upstream.status} — showing fallback: ${summary}`,
            })}\n${program}\n`,
          ),
        );
        controller.close();
      },
    });
    return new Response(fallbackStream, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(
        encoder.encode(
          `${JSON.stringify({ summary: `Streaming live from Gemini (${model}) into OpenUI Renderer` })}\n`,
        ),
      );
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
                content = stripFenceLine(content);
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

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
