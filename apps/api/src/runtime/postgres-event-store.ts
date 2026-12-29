import { and, asc, eq, gt } from "drizzle-orm";
import { iuiEventSchema, type IuiEvent } from "@iui/contracts";
import { withTenantTransaction, type IuiDatabase } from "../db/client.js";
import { runEvents } from "../db/schema.js";
import type { RunEventStore } from "./coordinator.js";

/**
 * Durable PostgreSQL-backed RunEventStore.
 * Every read and write runs inside `withTenantTransaction` so PostgreSQL RLS
 * enforces tenant isolation alongside explicit `organisation_id` predicates.
 */
export class PostgresRunEventStore implements RunEventStore {
  constructor(private readonly db: IuiDatabase) {}

  async append(event: IuiEvent): Promise<void> {
    const validated = iuiEventSchema.parse(event);

    await withTenantTransaction(this.db, validated.organisationId, async (tx) => {
      await tx
        .insert(runEvents)
        .values({
          id: validated.eventId,
          organisationId: validated.organisationId,
          projectId: validated.projectId,
          conversationId: validated.conversationId,
          runId: validated.runId,
          sequence: validated.sequence,
          protocol: validated.protocol,
          type: validated.type,
          payload: validated.payload as Record<string, unknown>,
          occurredAt: new Date(validated.occurredAt),
        })
        .onConflictDoNothing({ target: [runEvents.runId, runEvents.sequence] });
    });
  }

  async listSince(
    organisationId: string,
    runId: string,
    afterSequence?: number,
  ): Promise<IuiEvent[]> {
    const rows = await withTenantTransaction(this.db, organisationId, async (tx) => {
      const condition =
        afterSequence === undefined
          ? and(eq(runEvents.organisationId, organisationId), eq(runEvents.runId, runId))
          : and(
              eq(runEvents.organisationId, organisationId),
              eq(runEvents.runId, runId),
              gt(runEvents.sequence, afterSequence),
            );

      return tx.select().from(runEvents).where(condition).orderBy(asc(runEvents.sequence));
    });

    return rows.map((row) =>
      iuiEventSchema.parse({
        protocol: row.protocol,
        eventId: row.id,
        organisationId: row.organisationId,
        projectId: row.projectId,
        conversationId: row.conversationId,
        runId: row.runId,
        sequence: row.sequence,
        occurredAt: row.occurredAt.toISOString(),
        type: row.type,
        payload: row.payload,
      }),
    );
  }
}
