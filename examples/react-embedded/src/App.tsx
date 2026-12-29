import { IuiClient } from "@iui/sdk-core";
import { IuiSurfaceRenderer, type UiSurfaceRecord } from "@iui/sdk-react";

export interface EmbeddedAssistantProps {
  apiBaseUrl: string;
  sessionEndpoint: string;
  surface: UiSurfaceRecord;
}

/**
 * Minimal "Build with IUI" React integration example.
 * Fetches short-lived session tokens from the host app's backend — never exposes API keys.
 */
export function EmbeddedAssistantExample({
  apiBaseUrl,
  sessionEndpoint,
  surface,
}: EmbeddedAssistantProps) {
  const client = new IuiClient({
    baseUrl: apiBaseUrl,
    getSessionToken: async () => {
      const res = await fetch(sessionEndpoint, { method: "POST" });
      if (!res.ok) {
        throw new Error(`Session exchange failed (${res.status})`);
      }
      const data = (await res.json()) as { sessionToken: string };
      return data.sessionToken;
    },
  });

  return (
    <IuiSurfaceRenderer
      surface={surface}
      onAction={(actionName, payload) => {
        void client.submitUiAction("run_demo", surface.surfaceId, {
          actionName,
          idempotencyKey: `${surface.surfaceId}:${actionName}`,
          payload,
        });
      }}
    />
  );
}
