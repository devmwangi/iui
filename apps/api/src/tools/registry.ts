import type { z } from "zod";
import { evaluateToolPolicy } from "./policy.js";

export interface ToolExecutionContext {
  organisationId: string;
  projectId: string;
  grantedCapabilities: readonly string[];
  allowedToolNames: readonly string[];
  idempotencyKey: string;
  hasExplicitApproval: boolean;
}

export interface RegisteredTool<TInput extends z.ZodType, TOutput extends z.ZodType> {
  name: string;
  description: string;
  requiredCapability: string;
  requiresApproval: boolean;
  timeoutMs: number;
  inputSchema: TInput;
  outputSchema: TOutput;
  execute(input: z.infer<TInput>, signal: AbortSignal): Promise<z.infer<TOutput>>;
}

export interface ToolReceipt {
  idempotencyKey: string;
  toolName: string;
  status: "completed" | "failed" | "denied" | "approval_required";
  output?: Record<string, unknown>;
  errorCode?: string;
  errorMessage?: string;
}

/**
 * Trusted server-side tool registry.
 * Enforces allowlisting, authorization policy, Zod arg/result validation,
 * timeout, and idempotency before acknowledging any tool invocation.
 */
export class ToolRegistry {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private readonly tools = new Map<string, RegisteredTool<any, any>>();
  private readonly receipts = new Map<string, ToolReceipt>();

  register<TInput extends z.ZodType, TOutput extends z.ZodType>(
    tool: RegisteredTool<TInput, TOutput>,
  ): void {
    this.tools.set(tool.name, tool);
  }

  async invoke(
    toolName: string,
    rawArgs: unknown,
    ctx: ToolExecutionContext,
  ): Promise<ToolReceipt> {
    const receiptKey = `${ctx.organisationId}:${ctx.idempotencyKey}`;
    const existing = this.receipts.get(receiptKey);
    if (existing) {
      return existing; // Idempotent replay protection
    }

    const tool = this.tools.get(toolName);
    if (!tool) {
      const denied: ToolReceipt = {
        idempotencyKey: ctx.idempotencyKey,
        toolName,
        status: "denied",
        errorCode: "TOOL_POLICY_DENIED",
        errorMessage: `Unknown or unregistered tool "${toolName}"`,
      };
      this.receipts.set(receiptKey, denied);
      return denied;
    }

    const decision = evaluateToolPolicy({
      principalOrganisationId: ctx.organisationId,
      principalProjectId: ctx.projectId,
      grantedCapabilities: ctx.grantedCapabilities,
      tool: {
        organisationId: ctx.organisationId,
        projectId: ctx.projectId,
        name: tool.name,
        requiredCapability: tool.requiredCapability,
        requiresApproval: tool.requiresApproval,
        allowedInAssistantVersion: ctx.allowedToolNames.includes(tool.name),
      },
      hasExplicitApproval: ctx.hasExplicitApproval,
    });

    if (!decision.allowed) {
      const receipt: ToolReceipt = {
        idempotencyKey: ctx.idempotencyKey,
        toolName,
        status: decision.status,
        errorCode: decision.status === "denied" ? decision.code : "APPROVAL_REQUIRED",
        errorMessage: decision.reason,
      };
      this.receipts.set(receiptKey, receipt);
      return receipt;
    }

    const parsedInput = tool.inputSchema.safeParse(rawArgs);
    if (!parsedInput.success) {
      const failed: ToolReceipt = {
        idempotencyKey: ctx.idempotencyKey,
        toolName,
        status: "failed",
        errorCode: "VALIDATION_ERROR",
        errorMessage: "Tool arguments failed schema validation",
      };
      this.receipts.set(receiptKey, failed);
      return failed;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort("Tool timeout"), tool.timeoutMs);

    try {
      const rawOutput = await Promise.race([
        tool.execute(parsedInput.data, controller.signal),
        new Promise<never>((_, reject) => {
          controller.signal.addEventListener("abort", () => {
            reject(new Error("TOOL_TIMEOUT"));
          });
        }),
      ]);

      const parsedOutput = tool.outputSchema.safeParse(rawOutput);
      if (!parsedOutput.success) {
        const failed: ToolReceipt = {
          idempotencyKey: ctx.idempotencyKey,
          toolName,
          status: "failed",
          errorCode: "VALIDATION_ERROR",
          errorMessage: "Tool result failed output schema validation",
        };
        this.receipts.set(receiptKey, failed);
        return failed;
      }

      const completed: ToolReceipt = {
        idempotencyKey: ctx.idempotencyKey,
        toolName,
        status: "completed",
        output: parsedOutput.data as Record<string, unknown>,
      };
      this.receipts.set(receiptKey, completed);
      return completed;
    } catch (err) {
      const isTimeout = err instanceof Error && err.message === "TOOL_TIMEOUT";
      const failed: ToolReceipt = {
        idempotencyKey: ctx.idempotencyKey,
        toolName,
        status: "failed",
        errorCode: isTimeout ? "TOOL_TIMEOUT" : "INTERNAL_ERROR",
        errorMessage: isTimeout ? "Tool execution timed out" : "Tool execution failed",
      };
      this.receipts.set(receiptKey, failed);
      return failed;
    } finally {
      clearTimeout(timer);
    }
  }
}
