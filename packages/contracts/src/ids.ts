import { z } from "zod";

export const MAX_MESSAGE_TEXT_CHARS = 32_000;
export const MAX_CONTEXT_ENTRIES = 32;
export const MAX_CONTEXT_KEY_CHARS = 64;
export const MAX_CONTEXT_VALUE_CHARS = 512;
export const MAX_UI_PROPS_BYTES = 64_000;
export const MAX_TOOL_PAYLOAD_BYTES = 64_000;
export const MAX_IDEMPOTENCY_KEY_CHARS = 128;

export const uuidSchema = z.uuid();

export const idempotencyKeySchema = z
  .string()
  .min(1)
  .max(MAX_IDEMPOTENCY_KEY_CHARS)
  .regex(/^[A-Za-z0-9._:-]+$/, "Invalid idempotency key characters");

export const isoDateTimeSchema = z.iso.datetime({ offset: true });

export const safeUrlSchema = z.url().refine(
  (value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch {
      return false;
    }
  },
  { message: "URL must use https or http scheme" },
);

export type Uuid = z.infer<typeof uuidSchema>;
export type IdempotencyKey = z.infer<typeof idempotencyKeySchema>;

export function measureJsonBytes(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).byteLength;
}
