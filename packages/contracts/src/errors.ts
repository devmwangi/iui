import { z } from "zod";

export const apiErrorCodeSchema = z.enum([
  "UNAUTHORIZED",
  "FORBIDDEN",
  "TENANT_MISMATCH",
  "ORIGIN_DENIED",
  "VALIDATION_ERROR",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "TOOL_POLICY_DENIED",
  "TOOL_TIMEOUT",
  "UI_SCHEMA_INVALID",
  "PROVIDER_ERROR",
  "INTERNAL_ERROR",
]);

export const apiErrorEnvelopeSchema = z
  .object({
    code: apiErrorCodeSchema,
    message: z.string().min(1).max(500),
    requestId: z.string().min(1).max(128),
    details: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;
export type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelopeSchema>;
