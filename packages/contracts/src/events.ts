import { z } from "zod";
import {
  MAX_MESSAGE_TEXT_CHARS,
  MAX_TOOL_PAYLOAD_BYTES,
  MAX_UI_PROPS_BYTES,
  isoDateTimeSchema,
  measureJsonBytes,
  uuidSchema,
} from "./ids.js";

export const IUI_PROTOCOL_VERSION = "iui/1" as const;

const boundedJsonObject = (maxBytes: number) =>
  z.record(z.string(), z.unknown()).refine((value) => measureJsonBytes(value) <= maxBytes, {
    message: `JSON payload exceeds maximum size of ${maxBytes} bytes`,
  });

export const iuiEventEnvelopeBaseSchema = z.object({
  protocol: z.literal(IUI_PROTOCOL_VERSION),
  eventId: uuidSchema,
  organisationId: uuidSchema,
  projectId: uuidSchema,
  conversationId: uuidSchema,
  runId: uuidSchema,
  sequence: z.number().int().nonnegative(),
  occurredAt: isoDateTimeSchema,
  traceId: z.string().min(1).max(128).optional(),
});

const runStartedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("run.started"),
  payload: z
    .object({
      assistantVersionId: uuidSchema,
    })
    .strict(),
});

const runCompletedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("run.completed"),
  payload: z
    .object({
      finishReason: z.enum(["stop", "tool_calls", "length", "other"]).optional(),
    })
    .strict(),
});

const runFailedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("run.failed"),
  payload: z
    .object({
      code: z.string().min(1).max(64),
      message: z.string().min(1).max(500),
    })
    .strict(),
});

const runCancelledEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("run.cancelled"),
  payload: z
    .object({
      reason: z.string().max(256).optional(),
    })
    .strict(),
});

const messageStartedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("message.started"),
  payload: z
    .object({
      messageId: uuidSchema,
      role: z.enum(["assistant", "user"]),
    })
    .strict(),
});

const messageDeltaEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("message.delta"),
  payload: z
    .object({
      messageId: uuidSchema,
      text: z.string().max(MAX_MESSAGE_TEXT_CHARS),
    })
    .strict(),
});

const messageCompletedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("message.completed"),
  payload: z
    .object({
      messageId: uuidSchema,
      text: z.string().max(MAX_MESSAGE_TEXT_CHARS),
    })
    .strict(),
});

const toolCallStartedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("tool.call.started"),
  payload: z
    .object({
      toolCallId: uuidSchema,
      toolName: z.string().min(1).max(128),
      args: boundedJsonObject(MAX_TOOL_PAYLOAD_BYTES),
    })
    .strict(),
});

const toolCallCompletedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("tool.call.completed"),
  payload: z
    .object({
      toolCallId: uuidSchema,
      toolName: z.string().min(1).max(128),
      result: boundedJsonObject(MAX_TOOL_PAYLOAD_BYTES),
    })
    .strict(),
});

const toolCallFailedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("tool.call.failed"),
  payload: z
    .object({
      toolCallId: uuidSchema,
      toolName: z.string().min(1).max(128),
      code: z.string().min(1).max(64),
      message: z.string().min(1).max(500),
    })
    .strict(),
});

const uiSurfaceCreatedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("ui.surface.created"),
  payload: z
    .object({
      surfaceId: uuidSchema,
      messageId: uuidSchema,
      catalogVersion: z.string().min(1).max(32),
      componentType: z.string().min(1).max(64),
      props: boundedJsonObject(MAX_UI_PROPS_BYTES),
    })
    .strict(),
});

const uiSurfaceUpdatedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("ui.surface.updated"),
  payload: z
    .object({
      surfaceId: uuidSchema,
      catalogVersion: z.string().min(1).max(32),
      componentType: z.string().min(1).max(64),
      props: boundedJsonObject(MAX_UI_PROPS_BYTES),
    })
    .strict(),
});

const uiActionRequestedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("ui.action.requested"),
  payload: z
    .object({
      actionId: uuidSchema,
      surfaceId: uuidSchema,
      actionName: z.string().min(1).max(64),
    })
    .strict(),
});

const uiActionCompletedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("ui.action.completed"),
  payload: z
    .object({
      actionId: uuidSchema,
      surfaceId: uuidSchema,
      actionName: z.string().min(1).max(64),
      result: boundedJsonObject(MAX_TOOL_PAYLOAD_BYTES).optional(),
    })
    .strict(),
});

const uiActionRejectedEventSchema = iuiEventEnvelopeBaseSchema.extend({
  type: z.literal("ui.action.rejected"),
  payload: z
    .object({
      actionId: uuidSchema,
      surfaceId: uuidSchema,
      code: z.string().min(1).max(64),
      message: z.string().min(1).max(500),
    })
    .strict(),
});

export const iuiEventSchema = z.discriminatedUnion("type", [
  runStartedEventSchema,
  runCompletedEventSchema,
  runFailedEventSchema,
  runCancelledEventSchema,
  messageStartedEventSchema,
  messageDeltaEventSchema,
  messageCompletedEventSchema,
  toolCallStartedEventSchema,
  toolCallCompletedEventSchema,
  toolCallFailedEventSchema,
  uiSurfaceCreatedEventSchema,
  uiSurfaceUpdatedEventSchema,
  uiActionRequestedEventSchema,
  uiActionCompletedEventSchema,
  uiActionRejectedEventSchema,
]);

export type IuiEvent = z.infer<typeof iuiEventSchema>;
export type IuiEventType = IuiEvent["type"];
