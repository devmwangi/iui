const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(
  /\/+$/,
  "",
);

export interface CreateAssistantPayload {
  name: string;
  slug: string;
  model: string;
  instructions: string;
  toolIds: string[];
}

export interface ApiCallResult<T> {
  ok: true;
  data: T;
}

export interface ApiCallError {
  ok: false;
  message: string;
}

/**
 * Lightweight typed client for IUI Studio -> Control Plane API calls.
 * Never attaches provider keys or permanent secrets in browser requests.
 */
export async function createStudioAssistant(
  projectId: string,
  orgId: string,
  payload: CreateAssistantPayload,
): Promise<ApiCallResult<{ id: string; slug: string }> | ApiCallError> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/v1/projects/${encodeURIComponent(projectId)}/assistants`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-iui-org-id": orgId,
        },
        body: JSON.stringify(payload),
      },
    );

    if (!res.ok) {
      return { ok: false, message: `API returned HTTP ${res.status}` };
    }

    const data = (await res.json()) as { id: string; slug: string };
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      message: `Unable to reach IUI API at ${API_BASE_URL}. Start @iui/api to persist drafts.`,
    };
  }
}
