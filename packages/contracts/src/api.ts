import { z } from "zod";
import { hostContextSchema } from "./context.js";
import {
  MAX_MESSAGE_TEXT_CHARS,
  MAX_TOOL_PAYLOAD_BYTES,
  idempotencyKeySchema,
  isoDateTimeSchema,
  measureJsonBytes,
  uuidSchema,
} from "./ids.js";

export const embedSessionExchangeRequestSchema = z
  .object({
    embedId: z.string().min(1).max(128),
    origin: z.string().min(1).max(256),
    principalId: z.string().min(1).max(128),
    capabilities: z.array(z.string().min(1).max(64)).max(32).default([]),
    context: hostContextSchema.optional(),
  })
  .strict();

export const embedSessionExchangeResponseSchema = z
  .object({
    sessionToken: z.string().min(1),
    expiresAt: isoDateTimeSchema,
    assistantDeploymentId: uuidSchema,
  })
  .strict();

export const createConversationRequestSchema = z
  .object({
    assistantDeploymentId: uuidSchema,
    context: hostContextSchema.optional(),
  })
  .strict();

export const createRunRequestSchema = z
  .object({
    message: z.string().min(1).max(MAX_MESSAGE_TEXT_CHARS),
    idempotencyKey: idempotencyKeySchema.optional(),
    context: hostContextSchema.optional(),
  })
  .strict();

export const submitUiActionRequestSchema = z
  .object({
    actionName: z.string().min(1).max(64),
    idempotencyKey: idempotencyKeySchema,
    payload: z
      .record(z.string(), z.unknown())
      .refine((value) => measureJsonBytes(value) <= MAX_TOOL_PAYLOAD_BYTES, {
        message: `Action payload exceeds maximum size of ${MAX_TOOL_PAYLOAD_BYTES} bytes`,
      }),
  })
  .strict();

export type EmbedSessionExchangeRequest = z.infer<typeof embedSessionExchangeRequestSchema>;
export type EmbedSessionExchangeResponse = z.infer<typeof embedSessionExchangeResponseSchema>;
export type CreateConversationRequest = z.infer<typeof createConversationRequestSchema>;
export type CreateRunRequest = z.infer<typeof createRunRequestSchema>;
export type SubmitUiActionRequest = z.infer<typeof submitUiActionRequestSchema>;
