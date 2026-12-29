import { OPENUI_DEMO_PROGRAMS } from "@/lib/openui-programs";

function selectProgram(prompt: string): { summary: string; program: string } {
  const lower = prompt.toLowerCase();

  if (lower.includes("analytic") || lower.includes("traffic") || lower.includes("dashboard")) {
    const demo = OPENUI_DEMO_PROGRAMS.find((p) => p.id === "web-analytics")!;
    return {
      summary: "Streaming an interactive web analytics dashboard with live date range switching.",
      program: demo.code,
    };
  }

  if (lower.includes("saving") || lower.includes("retire") || lower.includes("invest")) {
    const demo = OPENUI_DEMO_PROGRAMS.find((p) => p.id === "savings-calculator")!;
    return {
      summary: "Streaming an interactive retirement savings calculator with live sliders.",
      program: demo.code,
    };
  }

  if (lower.includes("bill") || lower.includes("split") || lower.includes("check")) {
    const demo = OPENUI_DEMO_PROGRAMS.find((p) => p.id === "bill-splitter")!;
    return {
      summary: "Streaming an interactive bill splitter you can edit directly.",
      program: demo.code,
    };
  }

  if (lower.includes("gdp") || lower.includes("econom")) {
    const demo = OPENUI_DEMO_PROGRAMS.find((p) => p.id === "gdp-explorer")!;
    return {
      summary: "Streaming an interactive GDP explorer with sliders and a quiz.",
      program: demo.code,
    };
  }

  const orderMatch = prompt.match(/ord_[A-Za-z0-9_-]+/);
  const orderId = orderMatch ? orderMatch[0] : "ord_1001";
  const processing = orderId === "ord_1002";

  return {
    summary: `Authorized lookup_order_status for ${orderId}.`,
    program: `root = Card([head, Text("${processing ? "Packed at warehouse — awaiting carrier pickup." : "In transit — expected arrival tomorrow."}", "sm", "muted"), Divider(), Row([Text("Order ID", "xs", "muted"), Spacer(), Text("${orderId}", "xs", null, "semibold")], 2), Row([Button("Acknowledge", @Set($acked, true), $acked ? "soft" : "solid", null, "sm", $acked ? "check" : null)], 2), $acked ? Text("Acknowledged — recorded in runtime.", "xs", "success") : null], null, 3, 5)
$acked = false
head = Row([Title("Order ${orderId}", "md"), Spacer(), Badge("${processing ? "processing" : "shipped"}", "${processing ? "warning" : "success"}")], 2)`,
  };
}

/**
 * Streams OpenUI Lang 1.0 programs as chunked plain text for progressive rendering.
 * Server-side only — provider keys (when configured) never leave this route.
 */
export async function POST(req: Request): Promise<Response> {
  let prompt = "";
  try {
    const body = (await req.json()) as { prompt?: unknown };
    prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  } catch {
    return new Response("Invalid JSON body", { status: 400 });
  }

  if (!prompt) {
    return new Response("prompt is required", { status: 400 });
  }

  const { summary, program } = selectProgram(prompt);
  const lines = program.split("\n");
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(encoder.encode(`${JSON.stringify({ summary })}\n`));
      for (const line of lines) {
        controller.enqueue(encoder.encode(`${line}\n`));
        await new Promise((resolve) => setTimeout(resolve, 45));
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
