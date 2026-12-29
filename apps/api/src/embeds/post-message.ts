import { z } from "zod";
import { hostContextSchema } from "@iui/contracts";

export const embedBridgeMessageSchema = z.discriminatedUnion("type", [
  z
    .object({
      protocol: z.literal("iui-embed/1"),
      nonce: z.string().min(8).max(128),
      type: z.literal("ready"),
    })
    .strict(),
  z
    .object({
      protocol: z.literal("iui-embed/1"),
      nonce: z.string().min(8).max(128),
      type: z.literal("resize"),
      height: z.number().int().min(100).max(2000),
    })
    .strict(),
  z
    .object({
      protocol: z.literal("iui-embed/1"),
      nonce: z.string().min(8).max(128),
      type: z.literal("context.update"),
      context: hostContextSchema,
    })
    .strict(),
  z
    .object({
      protocol: z.literal("iui-embed/1"),
      nonce: z.string().min(8).max(128),
      type: z.literal("close"),
    })
    .strict(),
]);

export type EmbedBridgeMessage = z.infer<typeof embedBridgeMessageSchema>;

export function validateIncomingPostMessage(params: {
  origin: string;
  allowedOrigin: string;
  expectedNonce: string;
  data: unknown;
}): { ok: true; message: EmbedBridgeMessage } | { ok: false; reason: string } {
  if (
    params.origin.replace(/\/+$/, "").toLowerCase() !==
    params.allowedOrigin.replace(/\/+$/, "").toLowerCase()
  ) {
    return { ok: false, reason: "Untrusted postMessage origin" };
  }

  const parsed = embedBridgeMessageSchema.safeParse(params.data);
  if (!parsed.success) {
    return { ok: false, reason: "Invalid postMessage schema or type" };
  }

  if (parsed.data.nonce !== params.expectedNonce) {
    return { ok: false, reason: "postMessage nonce mismatch" };
  }

  return { ok: true, message: parsed.data };
}
