import { z } from "zod";
import type { RegisteredTool } from "./registry.js";

const lookupOrderInputSchema = z
  .object({
    orderId: z.string().min(1).max(64),
  })
  .strict();

const lookupOrderOutputSchema = z
  .object({
    orderId: z.string(),
    status: z.enum(["processing", "shipped", "delivered", "cancelled"]),
    summary: z.string(),
    updatedAt: z.string(),
  })
  .strict();

const DEMO_ORDERS = new Map<
  string,
  { status: "processing" | "shipped" | "delivered" | "cancelled"; summary: string }
>([
  ["ord_1001", { status: "shipped", summary: "In transit — expected arrival tomorrow" }],
  ["ord_1002", { status: "processing", summary: "Packed at warehouse, awaiting carrier" }],
]);

/**
 * Safe, deterministic Slice 1 demo tool registered on the server.
 */
export const lookupOrderStatusTool: RegisteredTool<
  typeof lookupOrderInputSchema,
  typeof lookupOrderOutputSchema
> = {
  name: "lookup_order_status",
  description: "Retrieves the current fulfillment status for a customer order ID.",
  requiredCapability: "orders:read",
  requiresApproval: false,
  timeoutMs: 5_000,
  inputSchema: lookupOrderInputSchema,
  outputSchema: lookupOrderOutputSchema,
  async execute(input) {
    const found = DEMO_ORDERS.get(input.orderId) ?? {
      status: "processing" as const,
      summary: "Order received and pending warehouse update",
    };
    return {
      orderId: input.orderId,
      status: found.status,
      summary: found.summary,
      updatedAt: "2026-12-29T10:00:00Z",
    };
  },
};
