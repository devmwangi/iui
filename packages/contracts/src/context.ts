import { z } from "zod";
import { MAX_CONTEXT_ENTRIES, MAX_CONTEXT_KEY_CHARS, MAX_CONTEXT_VALUE_CHARS } from "./ids.js";

const contextScalarSchema = z.union([
  z.string().max(MAX_CONTEXT_VALUE_CHARS),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

const contextKeySchema = z
  .string()
  .min(1)
  .max(MAX_CONTEXT_KEY_CHARS)
  .regex(/^[a-zA-Z0-9_.-]+$/, "Context key contains unsupported characters");

/**
 * Explicit, allowlisted context supplied by a host application.
 * Never carries authorization facts (organisationId, roles, or credentials).
 */
export const hostContextSchema = z
  .object({
    route: z.string().min(1).max(256).optional(),
    resourceType: z.string().min(1).max(64).optional(),
    resourceId: z.string().min(1).max(128).optional(),
    locale: z.string().min(2).max(16).optional(),
    attributes: z
      .record(contextKeySchema, contextScalarSchema)
      .refine((record) => Object.keys(record).length <= MAX_CONTEXT_ENTRIES, {
        message: `attributes must not exceed ${MAX_CONTEXT_ENTRIES} entries`,
      })
      .optional(),
  })
  .strict();

export type HostContext = z.infer<typeof hostContextSchema>;
