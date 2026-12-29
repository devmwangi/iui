export interface StudioAssistant {
  id: string;
  name: string;
  slug: string;
  status: "published" | "draft";
  version: number;
  model: string;
  provider: string;
  embedId: string;
  tools: string[];
  instructions: string;
  environment: string;
  allowedOrigins: string[];
  updatedAt: string;
}

export interface StudioRunRecord {
  runId: string;
  assistantName: string;
  principalId: string;
  toolName: string;
  status: "completed" | "denied" | "failed";
  surfaceType: string | null;
  traceId: string;
  startedAt: string;
}

/**
 * Local Slice 1 control-plane fixture data.
 * Replaced by authenticated /v1 API reads once Control Plane HTTP routes are wired.
 */
export const STUDIO_PROJECT = {
  organisationName: "TerraSept Solutions",
  projectName: "Commerce Support",
  environment: "production",
  allowedOrigins: ["https://app.example.com", "http://localhost:3000"],
};

export const INITIAL_ASSISTANTS: StudioAssistant[] = [
  {
    id: "asst_order_support",
    name: "Order Support Assistant",
    slug: "order-support",
    status: "published",
    version: 1,
    model: "gpt-5-mini",
    provider: "OpenAI (encrypted server-side)",
    embedId: "iui_emb_slice1_demo",
    tools: ["lookup_order_status"],
    instructions:
      "Help customers check order status using only the authorized lookup_order_status tool. Render a ConfirmationCard when returning order details.",
    environment: "production",
    allowedOrigins: ["https://app.example.com", "http://localhost:3000"],
    updatedAt: "2026-12-29",
  },
];

export const SAMPLE_RUNS: StudioRunRecord[] = [
  {
    runId: "run_01JFX9K2M4",
    assistantName: "Order Support Assistant",
    principalId: "visitor_1",
    toolName: "lookup_order_status",
    status: "completed",
    surfaceType: "ConfirmationCard",
    traceId: "trace-slice1-demo-01",
    startedAt: "2026-12-29 14:28",
  },
  {
    runId: "run_01JFX9M8P1",
    assistantName: "Order Support Assistant",
    principalId: "visitor_anon",
    toolName: "lookup_order_status",
    status: "denied",
    surfaceType: null,
    traceId: "trace-slice1-demo-02",
    startedAt: "2026-12-29 14:29",
  },
];
