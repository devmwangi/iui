import { sql } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const tenantCondition = sql`organisation_id = NULLIF(current_setting('app.current_tenant', true), '')::uuid`;

function tenantPolicies(prefix: string) {
  return [
    pgPolicy(`${prefix}_select`, { for: "select", to: "public", using: tenantCondition }),
    pgPolicy(`${prefix}_insert`, { for: "insert", to: "public", withCheck: tenantCondition }),
    pgPolicy(`${prefix}_update`, {
      for: "update",
      to: "public",
      using: tenantCondition,
      withCheck: tenantCondition,
    }),
    pgPolicy(`${prefix}_delete`, { for: "delete", to: "public", using: tenantCondition }),
  ];
}

// ---------------------------------------------------------------------------
// Control Plane (RLS-enforced per organisation_id)
// ---------------------------------------------------------------------------

export const projects = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("projects_org_slug_idx").on(table.organisationId, table.slug),
    ...tenantPolicies("projects"),
  ],
);

export const projectOrigins = pgTable(
  "project_origins",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    origin: text("origin").notNull(),
    environment: text("environment").default("production").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("project_origins_unique_idx").on(table.projectId, table.origin, table.environment),
    ...tenantPolicies("project_origins"),
  ],
);

export const projectApiKeys = pgTable(
  "project_api_keys",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    keyPrefix: text("key_prefix").notNull(),
    keyHash: text("key_hash").notNull(),
    scopes: jsonb("scopes").$type<string[]>().default([]).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("project_api_keys_hash_idx").on(table.keyHash),
    ...tenantPolicies("project_api_keys"),
  ],
);

export const providerConnections = pgTable(
  "provider_connections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    provider: text("provider").notNull(),
    encryptedSecret: text("encrypted_secret").notNull(),
    keyVersion: text("key_version").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  () => tenantPolicies("provider_connections"),
);

export const toolDefinitions = pgTable(
  "tool_definitions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull(),
    inputSchema: jsonb("input_schema").$type<Record<string, unknown>>().notNull(),
    outputSchema: jsonb("output_schema").$type<Record<string, unknown>>().notNull(),
    executorRef: text("executor_ref").notNull(),
    requiredCapability: text("required_capability").notNull(),
    requiresApproval: boolean("requires_approval").default(false).notNull(),
    timeoutMs: integer("timeout_ms").default(10_000).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("tool_definitions_project_name_idx").on(table.projectId, table.name),
    ...tenantPolicies("tool_definitions"),
  ],
);

export const assistants = pgTable(
  "assistants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("assistants_project_slug_idx").on(table.projectId, table.slug),
    ...tenantPolicies("assistants"),
  ],
);

export const assistantVersions = pgTable(
  "assistant_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    assistantId: uuid("assistant_id")
      .notNull()
      .references(() => assistants.id, { onDelete: "cascade" }),
    version: integer("version").notNull(),
    instructions: text("instructions").notNull(),
    providerConnectionId: uuid("provider_connection_id").references(() => providerConnections.id, {
      onDelete: "restrict",
    }),
    model: text("model").notNull(),
    toolIds: jsonb("tool_ids").$type<string[]>().default([]).notNull(),
    appearance: jsonb("appearance").$type<Record<string, unknown>>().default({}).notNull(),
    immutable: boolean("immutable").default(false).notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("assistant_versions_num_idx").on(table.assistantId, table.version),
    ...tenantPolicies("assistant_versions"),
  ],
);

export const assistantDeployments = pgTable(
  "assistant_deployments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    assistantId: uuid("assistant_id")
      .notNull()
      .references(() => assistants.id, { onDelete: "cascade" }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => assistantVersions.id, { onDelete: "restrict" }),
    environment: text("environment").default("production").notNull(),
    embedId: text("embed_id").notNull(),
    status: text("status").default("active").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("assistant_deployments_embed_idx").on(table.embedId),
    uniqueIndex("assistant_deployments_env_idx").on(table.assistantId, table.environment),
    ...tenantPolicies("assistant_deployments"),
  ],
);

// ---------------------------------------------------------------------------
// Interaction Plane (RLS-enforced per organisation_id)
// ---------------------------------------------------------------------------

export const conversations = pgTable(
  "conversations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    assistantId: uuid("assistant_id")
      .notNull()
      .references(() => assistants.id, { onDelete: "cascade" }),
    principalId: text("principal_id").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  () => tenantPolicies("conversations"),
);

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    parts: jsonb("parts").$type<Array<Record<string, unknown>>>().default([]).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  () => tenantPolicies("messages"),
);

export const runs = pgTable(
  "runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    assistantVersionId: uuid("assistant_version_id")
      .notNull()
      .references(() => assistantVersions.id, { onDelete: "restrict" }),
    status: text("status").default("started").notNull(),
    traceId: text("trace_id"),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  () => tenantPolicies("runs"),
);

export const runEvents = pgTable(
  "run_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    runId: uuid("run_id")
      .notNull()
      .references(() => runs.id, { onDelete: "cascade" }),
    sequence: integer("sequence").notNull(),
    protocol: text("protocol").default("iui/1").notNull(),
    type: text("type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("run_events_run_seq_idx").on(table.runId, table.sequence),
    ...tenantPolicies("run_events"),
  ],
);

export const toolCalls = pgTable(
  "tool_calls",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    runId: uuid("run_id")
      .notNull()
      .references(() => runs.id, { onDelete: "cascade" }),
    toolDefinitionId: uuid("tool_definition_id")
      .notNull()
      .references(() => toolDefinitions.id, { onDelete: "restrict" }),
    idempotencyKey: text("idempotency_key").notNull(),
    status: text("status").notNull(),
    input: jsonb("input").$type<Record<string, unknown>>().notNull(),
    output: jsonb("output").$type<Record<string, unknown>>(),
    error: jsonb("error").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("tool_calls_org_idem_idx").on(table.organisationId, table.idempotencyKey),
    ...tenantPolicies("tool_calls"),
  ],
);

export const uiSurfaces = pgTable(
  "ui_surfaces",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    runId: uuid("run_id")
      .notNull()
      .references(() => runs.id, { onDelete: "cascade" }),
    messageId: uuid("message_id")
      .notNull()
      .references(() => messages.id, { onDelete: "cascade" }),
    catalogVersion: text("catalog_version").notNull(),
    componentType: text("component_type").notNull(),
    props: jsonb("props").$type<Record<string, unknown>>().notNull(),
    actionSchema: jsonb("action_schema").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  () => tenantPolicies("ui_surfaces"),
);

export const uiActions = pgTable(
  "ui_actions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organisationId: uuid("organisation_id").notNull(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    runId: uuid("run_id")
      .notNull()
      .references(() => runs.id, { onDelete: "cascade" }),
    surfaceId: uuid("surface_id")
      .notNull()
      .references(() => uiSurfaces.id, { onDelete: "cascade" }),
    actionName: text("action_name").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    status: text("status").notNull(),
    result: jsonb("result").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("ui_actions_org_idem_idx").on(table.organisationId, table.idempotencyKey),
    ...tenantPolicies("ui_actions"),
  ],
);
