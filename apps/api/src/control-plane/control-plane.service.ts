import { randomUUID } from "node:crypto";
import { assertVersionMutable, generateEmbedId } from "../assistants/versioning.js";
import { generateProjectApiKey, verifyApiKeyHash, type KeyringCipher } from "../security/crypto.js";

export interface ProjectRecord {
  id: string;
  organisationId: string;
  name: string;
  slug: string;
  origins: string[];
  apiKeyPrefix?: string;
  apiKeyHash?: string;
}

export interface ProviderRecord {
  id: string;
  organisationId: string;
  projectId: string;
  name: string;
  provider: string;
  encryptedSecret: string;
  keyVersion: string;
}

export interface PublicProviderView {
  id: string;
  projectId: string;
  name: string;
  provider: string;
  keyVersion: string;
}

export interface AssistantRecord {
  id: string;
  organisationId: string;
  projectId: string;
  name: string;
  slug: string;
  draftVersion: {
    id: string;
    version: number;
    instructions: string;
    model: string;
    providerConnectionId?: string;
    toolIds: string[];
    immutable: boolean;
  };
  published?: {
    deploymentId: string;
    versionId: string;
    version: number;
    embedId: string;
    environment: string;
  };
}

export interface ControlPlaneStore {
  createProject(
    organisationId: string,
    input: { name: string; slug: string; origins?: string[] },
  ):
    | { project: Omit<ProjectRecord, "apiKeyHash">; apiKey: string }
    | Promise<{ project: Omit<ProjectRecord, "apiKeyHash">; apiKey: string }>;
  listProjects(
    organisationId: string,
  ): Array<Omit<ProjectRecord, "apiKeyHash">> | Promise<Array<Omit<ProjectRecord, "apiKeyHash">>>;
  addProvider(
    organisationId: string,
    projectId: string,
    input: { name: string; provider: string; apiKey: string },
  ): PublicProviderView | Promise<PublicProviderView>;
  createAssistant(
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
  ): AssistantRecord | Promise<AssistantRecord>;
  publishAssistant(
    organisationId: string,
    assistantId: string,
    environment?: string,
  ): NonNullable<AssistantRecord["published"]> | Promise<NonNullable<AssistantRecord["published"]>>;
  resolveEmbedExchange(
    embedId: string,
    apiKey: string,
  ):
    | {
        organisationId: string;
        projectId: string;
        assistantDeploymentId: string;
        allowedOrigins: string[];
      }
    | null
    | Promise<{
        organisationId: string;
        projectId: string;
        assistantDeploymentId: string;
        allowedOrigins: string[];
      } | null>;
}

/**
 * In-memory Slice 1 Control Plane service implementing tenant isolation,
 * encrypted secret storage, immutable assistant publishing, and hashed API keys.
 */
export class ControlPlaneService implements ControlPlaneStore {
  private readonly projects = new Map<string, ProjectRecord>();
  private readonly providers = new Map<string, ProviderRecord>();
  private readonly assistants = new Map<string, AssistantRecord>();
  private readonly embedIndex = new Map<string, { assistantId: string; projectId: string }>();

  constructor(private readonly cipher: KeyringCipher) {}

  createProject(
    organisationId: string,
    input: { name: string; slug: string; origins?: string[] },
  ): { project: Omit<ProjectRecord, "apiKeyHash">; apiKey: string } {
    const id = randomUUID();
    const generated = generateProjectApiKey();
    const record: ProjectRecord = {
      id,
      organisationId,
      name: input.name,
      slug: input.slug,
      origins: [...(input.origins ?? [])],
      apiKeyPrefix: generated.keyPrefix,
      apiKeyHash: generated.keyHash,
    };
    this.projects.set(id, record);
    const { apiKeyHash: _omit, ...publicProject } = record;
    void _omit;
    return { project: publicProject, apiKey: generated.plaintextKey };
  }

  listProjects(organisationId: string): Array<Omit<ProjectRecord, "apiKeyHash">> {
    return [...this.projects.values()]
      .filter((p) => p.organisationId === organisationId)
      .map(({ apiKeyHash: _omit, ...rest }) => {
        void _omit;
        return rest;
      });
  }

  addProvider(
    organisationId: string,
    projectId: string,
    input: { name: string; provider: string; apiKey: string },
  ): PublicProviderView {
    const project = this.requireProject(organisationId, projectId);
    const encrypted = this.cipher.encrypt(input.apiKey);
    const id = randomUUID();
    this.providers.set(id, {
      id,
      organisationId,
      projectId: project.id,
      name: input.name,
      provider: input.provider,
      encryptedSecret: encrypted.ciphertext,
      keyVersion: encrypted.keyVersion,
    });
    return {
      id,
      projectId: project.id,
      name: input.name,
      provider: input.provider,
      keyVersion: encrypted.keyVersion,
    };
  }

  createAssistant(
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
  ): AssistantRecord {
    const project = this.requireProject(organisationId, projectId);
    const id = randomUUID();
    const record: AssistantRecord = {
      id,
      organisationId,
      projectId: project.id,
      name: input.name,
      slug: input.slug,
      draftVersion: {
        id: randomUUID(),
        version: 1,
        instructions: input.instructions,
        model: input.model,
        providerConnectionId: input.providerConnectionId,
        toolIds: [...(input.toolIds ?? [])],
        immutable: false,
      },
    };
    this.assistants.set(id, record);
    return record;
  }

  publishAssistant(
    organisationId: string,
    assistantId: string,
    environment = "production",
  ): NonNullable<AssistantRecord["published"]> {
    const assistant = this.assistants.get(assistantId);
    if (!assistant || assistant.organisationId !== organisationId) {
      throw new Error("NOT_FOUND");
    }
    assertVersionMutable(assistant.draftVersion);
    assistant.draftVersion.immutable = true;

    const published = {
      deploymentId: randomUUID(),
      versionId: assistant.draftVersion.id,
      version: assistant.draftVersion.version,
      embedId: generateEmbedId(),
      environment,
    };
    assistant.published = published;
    this.embedIndex.set(published.embedId, {
      assistantId: assistant.id,
      projectId: assistant.projectId,
    });
    return published;
  }

  resolveEmbedExchange(
    embedId: string,
    apiKey: string,
  ): {
    organisationId: string;
    projectId: string;
    assistantDeploymentId: string;
    allowedOrigins: string[];
  } | null {
    const target = this.embedIndex.get(embedId);
    if (!target) {
      return null;
    }
    const project = this.projects.get(target.projectId);
    const assistant = this.assistants.get(target.assistantId);
    if (!project || !project.apiKeyHash || !assistant?.published) {
      return null;
    }
    if (!verifyApiKeyHash(apiKey, project.apiKeyHash)) {
      return null;
    }
    return {
      organisationId: project.organisationId,
      projectId: project.id,
      assistantDeploymentId: assistant.published.deploymentId,
      allowedOrigins: project.origins,
    };
  }

  private requireProject(organisationId: string, projectId: string): ProjectRecord {
    const project = this.projects.get(projectId);
    if (!project || project.organisationId !== organisationId) {
      throw new Error("NOT_FOUND");
    }
    return project;
  }
}
