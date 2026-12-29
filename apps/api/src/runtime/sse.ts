import type { IuiEvent } from "@iui/contracts";

/**
 * Formats an iui/1 event envelope as a standard Server-Sent Events (SSE) frame.
 * Uses the monotonic run sequence number as the SSE `id:` for Last-Event-ID replay.
 */
export function formatSseEvent(event: IuiEvent): string {
  return `id: ${event.sequence}\nevent: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
}

export function parseLastEventId(headerValue: string | string[] | undefined): number | undefined {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (!raw || raw.trim() === "") {
    return undefined;
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 0) {
    return undefined;
  }
  return parsed;
}
