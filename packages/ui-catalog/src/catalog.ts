import { z } from "zod";
import { MAX_UI_PROPS_BYTES, measureJsonBytes, safeUrlSchema } from "@iui/contracts";

export const IUI_CATALOG_VERSION = "1.0.0" as const;

const MAX_TABLE_COLUMNS = 12;
const MAX_TABLE_ROWS = 100;
const MAX_NESTING_DEPTH = 6;

function exceedsMaxDepth(value: unknown, maxDepth: number, current = 0): boolean {
  if (current > maxDepth) {
    return true;
  }
  if (typeof value !== "object" || value === null) {
    return false;
  }
  if (Array.isArray(value)) {
    return value.some((item) => exceedsMaxDepth(item, maxDepth, current + 1));
  }
  return Object.values(value).some((v) => exceedsMaxDepth(v, maxDepth, current + 1));
}

export const confirmationCardPropsSchema = z
  .object({
    title: z.string().min(1).max(160),
    description: z.string().min(1).max(1_000),
    statusLabel: z.string().max(64).optional(),
    detailsUrl: safeUrlSchema.optional(),
    actions: z
      .array(
        z
          .object({
            actionName: z.string().min(1).max(64),
            label: z.string().min(1).max(48),
            variant: z.enum(["primary", "secondary", "danger"]).default("primary"),
          })
          .strict(),
      )
      .min(1)
      .max(3),
  })
  .strict();

export const dataTablePropsSchema = z
  .object({
    title: z.string().min(1).max(160).optional(),
    columns: z
      .array(
        z
          .object({
            key: z.string().min(1).max(64),
            label: z.string().min(1).max(80),
          })
          .strict(),
      )
      .min(1)
      .max(MAX_TABLE_COLUMNS),
    rows: z
      .array(
        z.record(
          z.string().min(1).max(64),
          z.union([z.string().max(500), z.number().finite(), z.boolean(), z.null()]),
        ),
      )
      .max(MAX_TABLE_ROWS),
  })
  .strict();

export interface CatalogEntry<TProps extends z.ZodType> {
  readonly componentType: string;
  readonly catalogVersion: string;
  readonly propsSchema: TProps;
  readonly allowedActions: readonly string[];
}

export const CORE_UI_CATALOG = {
  ConfirmationCard: {
    componentType: "ConfirmationCard",
    catalogVersion: IUI_CATALOG_VERSION,
    propsSchema: confirmationCardPropsSchema,
    allowedActions: ["confirm", "cancel", "view_details"],
  },
  DataTable: {
    componentType: "DataTable",
    catalogVersion: IUI_CATALOG_VERSION,
    propsSchema: dataTablePropsSchema,
    allowedActions: ["select_row"],
  },
} as const;

export type SupportedComponentType = keyof typeof CORE_UI_CATALOG;

export type SurfaceValidationResult =
  | { ok: true; componentType: SupportedComponentType; props: Record<string, unknown> }
  | { ok: false; code: "UI_SCHEMA_INVALID"; reason: string };

/**
 * Validates declarative UI payloads against the trusted IUI catalog.
 * Fails closed on unknown component types, version mismatches, deep nesting,
 * oversized JSON, or disallowed URL schemes.
 */
export function validateUiSurface(input: {
  catalogVersion: string;
  componentType: string;
  props: unknown;
}): SurfaceValidationResult {
  if (input.catalogVersion !== IUI_CATALOG_VERSION) {
    return {
      ok: false,
      code: "UI_SCHEMA_INVALID",
      reason: `Unsupported catalog version "${input.catalogVersion}"`,
    };
  }

  const entry =
    input.componentType in CORE_UI_CATALOG
      ? CORE_UI_CATALOG[input.componentType as SupportedComponentType]
      : undefined;

  if (!entry) {
    return {
      ok: false,
      code: "UI_SCHEMA_INVALID",
      reason: `Unknown component type "${input.componentType}"`,
    };
  }

  if (exceedsMaxDepth(input.props, MAX_NESTING_DEPTH)) {
    return {
      ok: false,
      code: "UI_SCHEMA_INVALID",
      reason: `UI props exceed maximum nesting depth of ${MAX_NESTING_DEPTH}`,
    };
  }

  if (measureJsonBytes(input.props) > MAX_UI_PROPS_BYTES) {
    return {
      ok: false,
      code: "UI_SCHEMA_INVALID",
      reason: `UI props exceed maximum size of ${MAX_UI_PROPS_BYTES} bytes`,
    };
  }

  const parsed = entry.propsSchema.safeParse(input.props);
  if (!parsed.success) {
    return {
      ok: false,
      code: "UI_SCHEMA_INVALID",
      reason: "UI props failed component schema validation",
    };
  }

  return {
    ok: true,
    componentType: entry.componentType as SupportedComponentType,
    props: parsed.data as Record<string, unknown>,
  };
}
