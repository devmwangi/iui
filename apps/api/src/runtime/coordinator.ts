import { randomUUID } from "node:crypto";
import { IUI_PROTOCOL_VERSION, iuiEventSchema, type IuiEvent } from "@iui/contracts";

export interface RunEventRecord {
  event: IuiEvent;
}

/**
 * In-memory durable-contract event store interface for Slice 1 unit/integration use.
 * Production paths persist directly to Postgres `run_events` (unique run_id + sequence)
 * inside `withTenantTransaction`.
 */
export interface RunEventStore {
  append(event: IuiEvent): Promise<void>;
  listSince(organisationId: string, runId: string, afterSequence?: number): Promise<IuiEvent[]>;
}

export class InMemoryRunEventStore implements RunEventStore {
  private readonly events = new Map<string, IuiEvent[]>();

  private key(organisationId: string, runId: string): string {
    return `${organisationId}:${runId}`;
  }

  async append(event: IuiEvent): Promise<void> {
    const validated = iuiEventSchema.parse(event);
    const k = this.key(validated.organisationId, validated.runId);
    const list = this.events.get(k) ?? [];
    const existing = list.find((item) => item.sequence === validated.sequence);
    if (existing) {
      return; // Idempotent append on duplicate sequence
    }
    list.push(validated);
    list.sort((a, b) => a.sequence - b.sequence);
    this.events.set(k, list);
  }

  async listSince(
    organisationId: string,
    runId: string,
    afterSequence?: number,
  ): Promise<IuiEvent[]> {
    const list = this.events.get(this.key(organisationId, runId)) ?? [];
    if (afterSequence === undefined) {
      return [...list];
    }
    return list.filter((event) => event.sequence > afterSequence);
  }
}

export class RunCoordinator {
  private readonly abortControllers = new Map<string, AbortController>();

  constructor(private readonly store: RunEventStore) {}

  registerAbortController(runId: string): AbortController {
    const controller = new AbortController();
    this.abortControllers.set(runId, controller);
    return controller;
  }

  releaseAbortController(runId: string): void {
    this.abortControllers.delete(runId);
  }

  async cancelRun(params: {
    organisationId: string;
    projectId: string;
    conversationId: string;
    runId: string;
    reason?: string;
  }): Promise<IuiEvent> {
    const controller = this.abortControllers.get(params.runId);
    if (controller && !controller.signal.aborted) {
      controller.abort(params.reason ?? "Cancelled by caller");
    }

    const existing = await this.store.listSince(params.organisationId, params.runId);
    const nextSequence = existing.length === 0 ? 0 : existing[existing.length - 1]!.sequence + 1;

    const cancelledEvent: IuiEvent = {
      protocol: IUI_PROTOCOL_VERSION,
      eventId: randomUUID(),
      organisationId: params.organisationId,
      projectId: params.projectId,
      conversationId: params.conversationId,
      runId: params.runId,
      sequence: nextSequence,
      occurredAt: new Date().toISOString(),
      type: "run.cancelled",
      payload: params.reason ? { reason: params.reason } : {},
    };

    await this.store.append(cancelledEvent);
    this.releaseAbortController(params.runId);
    return cancelledEvent;
  }

  async replay(organisationId: string, runId: string, afterSequence?: number): Promise<IuiEvent[]> {
    return this.store.listSince(organisationId, runId, afterSequence);
  }
}
