export interface RuntimeTraceRecord {
  runId?: string;
  source: "iui-api" | "studio-local";
}

/**
 * Bridges Studio Playground turns into @iui/api's shared runtime when reachable.
 * Never throws or blocks streaming if the API server is offline during local UI dev.
 */
export async function tryRecordRunInApi(params: {
  prompt: string;
  apiBaseUrl?: string;
  sessionToken?: string;
  assistantDeploymentId?: string;
}): Promise<RuntimeTraceRecord> {
  const baseUrl = (
    params.apiBaseUrl ??
    process.env.IUI_API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:4000"
  ).replace(/\/+$/, "");

  const token = params.sessionToken ?? process.env.IUI_STUDIO_SESSION_TOKEN;
  const deploymentId = params.assistantDeploymentId ?? "33333333-3333-4333-8333-333333333333";

  if (!token) {
    return { source: "studio-local" };
  }

  try {
    const convRes = await fetch(`${baseUrl}/v1/conversations`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ assistantDeploymentId: deploymentId }),
      signal: AbortSignal.timeout(1500),
    });

    if (!convRes.ok) {
      return { source: "studio-local" };
    }

    const conv = (await convRes.json()) as { conversationId: string };
    const runRes = await fetch(
      `${baseUrl}/v1/conversations/${encodeURIComponent(conv.conversationId)}/runs`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: params.prompt }),
        signal: AbortSignal.timeout(2500),
      },
    );

    if (!runRes.ok) {
      return { source: "studio-local" };
    }

    const run = (await runRes.json()) as { runId: string };
    return { runId: run.runId, source: "iui-api" };
  } catch {
    return { source: "studio-local" };
  }
}
