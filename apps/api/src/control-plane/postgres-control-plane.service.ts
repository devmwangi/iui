import { and, desc, eq } from "drizzle-orm";
import { assertVersionMutable, generateEmbedId } from "../assistants/versioning.js";
import { withTenantTransaction, type IuiDatabase } from "../db/client.js";
import {
  assistantDeployments,
  assistants,
  assistantVersions,
  projectApiKeys,
  projectOrigins,
  projects,
  providerConnections,
} from "../db/schema.js";
import { generateProjectApiKey, verifyApiKeyHash, type KeyringCipher } from "../security/crypto.js";
import type {
  AssistantRecord,
  ControlPlaneStore,
  ProjectRecord,
  PublicProviderView,
} from "./control-plane.service.js";

/**
 * PostgreSQL 18 RLS-backed Control Plane store.
 * Every operation runs inside `withTenantTransaction` so `app.current_tenant`
 * is always enforced at the database layer.
 */
export class PostgresControlPlaneService implements ControlPlaneStore {
  constructor(
    private readonly db: IuiDatabase,
    private readonly cipher: KeyringCipher,
  ) {}

  async createProject(
    organisationId: string,
    input: { name: string; slug: string; origins?: string[] },
  ): Promise<{ project: Omit<ProjectRecord, "apiKeyHash">; apiKey: string }> {
    const generated = generateProjectApiKey();
    const origins = [...(input.origins ?? [])];

    const project = await withTenantTransaction(this.db, organisationId, async (tx) => {
      const [inserted] = await tx
        .insert(projects)
        .values({ organisationId, name: input.name, slug: input.slug })
        .returning();

      if (!inserted) {
        throw new Error("FAILED_TO_CREATE_PROJECT");
      }

      if (origins.length > 0) {
        await tx.insert(projectOrigins).values(
          origins.map((origin) => ({
            organisationId,
            projectId: inserted.id,
            origin,
            environment: "production",
          })),
        );
      }

      await tx.insert(projectApiKeys).values({
        organisationId,
        projectId: inserted.id,
        name: "default",
        keyPrefix: generated.keyPrefix,
        keyHash: generated.keyHash,
        scopes: ["embed:session"],
      });

      return {
        id: inserted.id,
        organisationId: inserted.organisationId,
        name: inserted.name,
        slug: inserted.slug,
        origins,
        apiKeyPrefix: generated.keyPrefix,
      };
    });

    return { project, apiKey: generated.plaintextKey };
  }

  async listProjects(organisationId: string): Promise<Array<Omit<ProjectRecord, "apiKeyHash">>> {
    return withTenantTransaction(this.db, organisationId, async (tx) => {
      const rows = await tx.select().from(projects);
      const originRows = await tx.select().from(projectOrigins);
      const keyRows = await tx.select().from(projectApiKeys);

      return rows.map((row) => ({
        id: row.id,
        organisationId: row.organisationId,
        name: row.name,
        slug: row.slug,
        origins: originRows.filter((o) => o.projectId === row.id).map((o) => o.origin),
        apiKeyPrefix: keyRows.find((k) => k.projectId === row.id && !k.revokedAt)?.keyPrefix,
      }));
    });
  }

  async addProvider(
    organisationId: string,
    projectId: string,
    input: { name: string; provider: string; apiKey: string },
  ): Promise<PublicProviderView> {
    const encrypted = this.cipher.encrypt(input.apiKey);
    return withTenantTransaction(this.db, organisationId, async (tx) => {
      const [project] = await tx.select().from(projects).where(eq(projects.id, projectId));
      if (!project) {
        throw new Error("NOT_FOUND");
      }
      const [created] = await tx
        .insert(providerConnections)
        .values({
          organisationId,
          projectId,
          name: input.name,
          provider: input.provider,
          encryptedSecret: encrypted.ciphertext,
          keyVersion: encrypted.keyVersion,
        })
        .returning();
      if (!created) {
        throw new Error("FAILED_TO_CREATE_PROVIDER");
      }
      return {
        id: created.id,
        projectId: created.projectId,
        name: created.name,
        provider: created.provider,
        keyVersion: created.keyVersion,
      };
    });
  }

  async createAssistant(
    organisationId: string,
    projectId: string,
    input: {
      name: string;
      slug: string;
      instructions: string;
      model: string;
      providerConnectionId?: string;
      toolIds?: string[];
    },
  ): Promise<AssistantRecord> {
    return withTenantTransaction(this.db, organisationId, async (tx) => {
      const [project] = await tx.select().from(projects).where(eq(projects.id, projectId));
      if (!project) {
        throw new Error("NOT_FOUND");
      }
      const [assistant] = await tx
        .insert(assistants)
        .values({ organisationId, projectId, name: input.name, slug: input.slug })
        .returning();
      if (!assistant) {
        throw new Error("FAILED_TO_CREATE_ASSISTANT");
      }
      const [version] = await tx
        .insert(assistantVersions)
        .values({
          organisationId,
          projectId,
          assistantId: assistant.id,
          version: 1,
          instructions: input.instructions,
          model: input.model,
          providerConnectionId: input.providerConnectionId ?? null,
          toolIds: [...(input.toolIds ?? [])],
          immutable: false,
        })
        .returning();
      if (!version) {
        throw new Error("FAILED_TO_CREATE_VERSION");
      }
      return {
        id: assistant.id,
        organisationId: assistant.organisationId,
        projectId: assistant.projectId,
        name: assistant.name,
        slug: assistant.slug,
        draftVersion: {
          id: version.id,
          version: version.version,
          instructions: version.instructions,
          model: version.model,
          providerConnectionId: version.providerConnectionId ?? undefined,
          toolIds: version.toolIds,
          immutable: version.immutable,
        },
      };
    });
  }

  async publishAssistant(
    organisationId: string,
    assistantId: string,
    environment = "production",
  ): Promise<NonNullable<AssistantRecord["published"]>> {
    return withTenantTransaction(this.db, organisationId, async (tx) => {
      const [assistant] = await tx.select().from(assistants).where(eq(assistants.id, assistantId));
      if (!assistant) {
        throw new Error("NOT_FOUND");
      }
      const [latestVersion] = await tx
        .select()
        .from(assistantVersions)
        .where(eq(assistantVersions.assistantId, assistantId))
        .orderBy(desc(assistantVersions.version))
        .limit(1);

      if (!latestVersion) {
        throw new Error("NOT_FOUND");
      }
      assertVersionMutable({ immutable: latestVersion.immutable });

      await tx
        .update(assistantVersions)
        .set({ immutable: true, publishedAt: new Date() })
        .where(eq(assistantVersions.id, latestVersion.id));

      const embedId = generateEmbedId();
      const [deployment] = await tx
        .insert(assistantDeployments)
        .values({
          organisationId,
          projectId: assistant.projectId,
          assistantId: assistant.id,
          versionId: latestVersion.id,
          environment,
          embedId,
          status: "active",
        })
        .returning();

      if (!deployment) {
        throw new Error("FAILED_TO_PUBLISH");
      }

      return {
        deploymentId: deployment.id,
        versionId: latestVersion.id,
        version: latestVersion.version,
        embedId: deployment.embedId,
        environment: deployment.environment,
      };
    });
  }

  async resolveEmbedExchange(
    embedId: string,
    apiKey: string,
  ): Promise<{
    organisationId: string;
    projectId: string;
    assistantDeploymentId: string;
    allowedOrigins: string[];
  } | null> {
    // Embed exchange runs without an existing session; verify API key hash directly.
    const [deployment] = await this.db
      .select()
      .from(assistantDeployments)
      .where(
        and(eq(assistantDeployments.embedId, embedId), eq(assistantDeployments.status, "active")),
      )
      .limit(1);

    if (!deployment) {
      return null;
    }

    return withTenantTransaction(this.db, deployment.organisationId, async (tx) => {
      const keys = await tx
        .select()
        .from(projectApiKeys)
        .where(eq(projectApiKeys.projectId, deployment.projectId));

      const matched = keys.some((k) => !k.revokedAt && verifyApiKeyHash(apiKey, k.keyHash));
      if (!matched) {
        return null;
      }

      const origins = await tx
        .select()
        .from(projectOrigins)
        .where(eq(projectOrigins.projectId, deployment.projectId));

      return {
        organisationId: deployment.organisationId,
        projectId: deployment.projectId,
        assistantDeploymentId: deployment.id,
        allowedOrigins: origins.map((o) => o.origin),
      };
    });
  }
}
