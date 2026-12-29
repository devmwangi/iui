import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { IUI_PROTOCOL_VERSION } from "@iui/contracts";
import { createDatabase, withTenantTransaction } from "../src/db/client.js";
import { assistantVersions, assistants, conversations, projects, runs } from "../src/db/schema.js";
import { PostgresRunEventStore } from "../src/runtime/postgres-event-store.js";

const DB_URL = process.env.IUI_TEST_DATABASE_URL;
const describeIfDb = DB_URL ? describe : describe.skip;

describeIfDb("PostgresRunEventStore (live PG18 + RLS)", () => {
  const { pool, db } = createDatabase(DB_URL!);

  afterAll(async () => {
    await pool.end();
  });

  it("persists events idempotently, replays after sequence, and isolates tenants", async () => {
    const store = new PostgresRunEventStore(db);
    const orgA = randomUUID();
    const orgB = randomUUID();

    // Seed minimum FK graph for Tenant A
    const seeded = await withTenantTransaction(db, orgA, async (tx) => {
      const [project] = await tx
        .insert(projects)
        .values({ organisationId: orgA, name: "Event Test Proj", slug: `ev-${orgA.slice(0, 8)}` })
        .returning();
      const [assistant] = await tx
        .insert(assistants)
        .values({
          organisationId: orgA,
          projectId: project!.id,
          name: "Event Test Asst",
          slug: `asst-${orgA.slice(0, 8)}`,
        })
        .returning();
      const [version] = await tx
        .insert(assistantVersions)
        .values({
          organisationId: orgA,
          projectId: project!.id,
          assistantId: assistant!.id,
          version: 1,
          instructions: "Test",
          model: "gpt-5-mini",
          immutable: true,
        })
        .returning();
      const [conv] = await tx
        .insert(conversations)
        .values({
          organisationId: orgA,
          projectId: project!.id,
          assistantId: assistant!.id,
          principalId: "test-user",
        })
        .returning();
      const [run] = await tx
        .insert(runs)
        .values({
          organisationId: orgA,
          projectId: project!.id,
          conversationId: conv!.id,
          assistantVersionId: version!.id,
          status: "started",
        })
        .returning();
      return {
        projectId: project!.id,
        conversationId: conv!.id,
        runId: run!.id,
        versionId: version!.id,
      };
    });

    const ev0 = {
      protocol: IUI_PROTOCOL_VERSION,
      eventId: randomUUID(),
      organisationId: orgA,
      projectId: seeded.projectId,
      conversationId: seeded.conversationId,
      runId: seeded.runId,
      sequence: 0,
      occurredAt: new Date().toISOString(),
      type: "run.started" as const,
      payload: { assistantVersionId: seeded.versionId },
    };

    const ev1 = {
      protocol: IUI_PROTOCOL_VERSION,
      eventId: randomUUID(),
      organisationId: orgA,
      projectId: seeded.projectId,
      conversationId: seeded.conversationId,
      runId: seeded.runId,
      sequence: 1,
      occurredAt: new Date().toISOString(),
      type: "run.completed" as const,
      payload: { finishReason: "stop" as const },
    };

    await store.append(ev0);
    await store.append(ev0); // Duplicate sequence — safely ignored
    await store.append(ev1);

    const allA = await store.listSince(orgA, seeded.runId);
    expect(allA.map((e) => e.sequence)).toEqual([0, 1]);

    const after0 = await store.listSince(orgA, seeded.runId, 0);
    expect(after0.map((e) => e.sequence)).toEqual([1]);

    // Cross-tenant read as Tenant B MUST return 0 rows
    const leakCheck = await store.listSince(orgB, seeded.runId);
    expect(leakCheck).toHaveLength(0);

    // Cleanup seeded Tenant A graph via cascade on project delete
    await withTenantTransaction(db, orgA, async (tx) => {
      const { eq } = await import("drizzle-orm");
      await tx.delete(projects).where(eq(projects.id, seeded.projectId));
    });
  });
});
