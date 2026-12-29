import { iuiEventSchema, type IuiEvent } from "@iui/contracts";

/**
 * Parses a raw Server-Sent Events (SSE) stream chunk into validated iui/1 events.
 * Safely skips comments, unknown event types, and malformed frames.
 */
export function parseSseBuffer(buffer: string): {
  events: IuiEvent[];
  remainder: string;
} {
  const normalized = buffer.replace(/\r\n/g, "\n");
  const blocks = normalized.split("\n\n");
  const remainder = blocks.pop() ?? "";
  const events: IuiEvent[] = [];

  for (const block of blocks) {
    if (!block.trim() || block.startsWith(":")) {
      continue;
    }
    const dataLines: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }
    if (dataLines.length === 0) {
      continue;
    }
    try {
      const json: unknown = JSON.parse(dataLines.join("\n"));
      const parsed = iuiEventSchema.safeParse(json);
      if (parsed.success) {
        events.push(parsed.data);
      }
    } catch {
      // Ignore malformed JSON frames cleanly
    }
  }

  return { events, remainder };
}

/**
 * Tracks seen sequence numbers per run so reconnect replays never duplicate UI updates.
 */
export class EventDeduplicator {
  private readonly seenByRun = new Map<string, Set<number>>();

  shouldProcess(event: IuiEvent): boolean {
    let seen = this.seenByRun.get(event.runId);
    if (!seen) {
      seen = new Set();
      this.seenByRun.set(event.runId, seen);
    }
    if (seen.has(event.sequence)) {
      return false;
    }
    seen.add(event.sequence);
    return true;
  }

  lastSequence(runId: string): number | undefined {
    const seen = this.seenByRun.get(runId);
    if (!seen || seen.size === 0) {
      return undefined;
    }
    return Math.max(...seen);
  }
}
