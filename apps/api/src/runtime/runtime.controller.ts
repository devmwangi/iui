import { randomUUID } from "node:crypto";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  Param,
  Post,
  Res,
  UnauthorizedException,
} from "@nestjs/common";
import {
  IUI_PROTOCOL_VERSION,
  createConversationRequestSchema,
  createRunRequestSchema,
  submitUiActionRequestSchema,
} from "@iui/contracts";
import type { ModelProvider } from "@iui/integration-ai-sdk";
import { lookupOrderStatusTool } from "../tools/demo-tools.js";
import { ToolRegistry } from "../tools/registry.js";
import { InMemoryRunEventStore, RunCoordinator } from "./coordinator.js";
import { createDeterministicDemoModelProvider } from "./demo-model-provider.js";
import { formatSseEvent, parseLastEventId } from "./sse.js";
import { verifyEmbedSessionToken, type EmbedSessionClaims } from "../embeds/session.js";

export const RUNTIME_SERVICES = Symbol("RUNTIME_SERVICES");

export interface RuntimeServices {
  eventStore: InMemoryRunEventStore;
  coordinator: RunCoordinator;
  toolRegistry: ToolRegistry;
  modelProvider: ModelProvider;
  embedJwtSecret: string;
}

export function createDefaultRuntimeServices(
  embedJwtSecret: string,
  modelProvider: ModelProvider = createDeterministicDemoModelProvider(),
): RuntimeServices {
  const eventStore = new InMemoryRunEventStore();
  const coordinator = new RunCoordinator(eventStore);
  const toolRegistry = new ToolRegistry();
  toolRegistry.register(lookupOrderStatusTool);
  return { eventStore, coordinator, toolRegistry, modelProvider, embedJwtSecret };
}

interface SseWritableResponse {
  setHeader(name: string, value: string): void;
  flushHeaders(): void;
  write(chunk: string): void;
  end(): void;
}

@Controller("v1")
export class RuntimeController {
  constructor(@Inject(RUNTIME_SERVICES) private readonly services: RuntimeServices) {}

  private authenticate(authHeader: string | undefined): EmbedSessionClaims {
    if (!authHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedException("Missing Bearer session token");
    }
    const token = authHeader.slice(7).trim();
    const verified = verifyEmbedSessionToken(token, this.services.embedJwtSecret);
    if (!verified.ok) {
      throw new UnauthorizedException(verified.reason);
    }
    return verified.claims;
  }

  @Post("conversations")
  createConversation(
    @Headers("authorization") authHeader: string | undefined,
    @Body() rawBody: unknown,
  ) {
    const claims = this.authenticate(authHeader);
    const parsed = createConversationRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException("Invalid conversation request");
    }
    return {
      conversationId: randomUUID(),
      organisationId: claims.organisationId,
      projectId: claims.projectId,
    };
  }

  @Post("conversations/:conversationId/runs")
  async createRun(
    @Headers("authorization") authHeader: string | undefined,
    @Param("conversationId") conversationId: string,
    @Body() rawBody: unknown,
  ) {
    const claims = this.authenticate(authHeader);
    const parsed = createRunRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException("Invalid run request");
    }

    const runId = randomUUID();
    const messageId = randomUUID();
    const surfaceId = randomUUID();
    const abortController = this.services.coordinator.registerAbortController(runId);

    let sequence = 0;
    const base = () => ({
      protocol: IUI_PROTOCOL_VERSION,
      eventId: randomUUID(),
      organisationId: claims.organisationId,
      projectId: claims.projectId,
      conversationId,
      runId,
      sequence: sequence++,
      occurredAt: new Date().toISOString(),
    });

    await this.services.eventStore.append({
      ...base(),
      type: "run.started",
      payload: { assistantVersionId: claims.assistantDeploymentId },
    });

    await this.services.eventStore.append({
      ...base(),
      type: "message.started",
      payload: { messageId, role: "assistant" },
    });

    let accumulatedText = "";

    try {
      for await (const chunk of this.services.modelProvider.stream({
        messages: [{ role: "user", content: parsed.data.message }],
        abortSignal: abortController.signal,
      })) {
        if (chunk.type === "text-delta") {
          accumulatedText += chunk.text;
          await this.services.eventStore.append({
            ...base(),
            type: "message.delta",
            payload: { messageId, text: chunk.text },
          });
        } else if (chunk.type === "tool-call") {
          const receipt = await this.services.toolRegistry.invoke(chunk.toolName, chunk.args, {
            organisationId: claims.organisationId,
            projectId: claims.projectId,
            grantedCapabilities: claims.capabilities,
            allowedToolNames: ["lookup_order_status"],
            idempotencyKey: parsed.data.idempotencyKey ?? `${runId}:${chunk.toolName}`,
            hasExplicitApproval: false,
          });

          if (receipt.status === "completed" && receipt.output) {
            await this.services.eventStore.append({
              ...base(),
              type: "tool.call.completed",
              payload: {
                toolCallId: chunk.toolCallId,
                toolName: chunk.toolName,
                result: receipt.output,
              },
            });
            await this.services.eventStore.append({
              ...base(),
              type: "ui.surface.created",
              payload: {
                surfaceId,
                messageId,
                catalogVersion: "1.0.0",
                componentType: "ConfirmationCard",
                props: {
                  title: `Order ${String(receipt.output.orderId)}`,
                  description: String(receipt.output.summary),
                  statusLabel: String(receipt.output.status),
                  actions: [{ actionName: "confirm", label: "Acknowledge", variant: "primary" }],
                },
              },
            });
            const summary = `Order ${String(receipt.output.orderId)} is ${String(receipt.output.status)}.`;
            accumulatedText += summary;
            await this.services.eventStore.append({
              ...base(),
              type: "message.delta",
              payload: { messageId, text: summary },
            });
          } else {
            await this.services.eventStore.append({
              ...base(),
              type: "tool.call.failed",
              payload: {
                toolCallId: chunk.toolCallId,
                toolName: chunk.toolName,
                code: receipt.errorCode ?? "TOOL_POLICY_DENIED",
                message: receipt.errorMessage ?? "Tool execution denied",
              },
            });
          }
        } else if (chunk.type === "error") {
          await this.services.eventStore.append({
            ...base(),
            type: "run.failed",
            payload: { code: chunk.code, message: chunk.message },
          });
          return { runId, messageId };
        } else if (chunk.type === "finish") {
          await this.services.eventStore.append({
            ...base(),
            type: "message.completed",
            payload: { messageId, text: accumulatedText },
          });
          await this.services.eventStore.append({
            ...base(),
            type: "run.completed",
            payload: { finishReason: chunk.finishReason },
          });
        }
      }
    } finally {
      this.services.coordinator.releaseAbortController(runId);
    }

    return { runId, messageId };
  }

  @Get("runs/:runId/events")
  async streamEvents(
    @Headers("authorization") authHeader: string | undefined,
    @Headers("last-event-id") lastEventId: string | string[] | undefined,
    @Param("runId") runId: string,
    @Res() res: SseWritableResponse,
  ): Promise<void> {
    const claims = this.authenticate(authHeader);
    const afterSequence = parseLastEventId(lastEventId);

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    const events = await this.services.coordinator.replay(
      claims.organisationId,
      runId,
      afterSequence,
    );
    for (const event of events) {
      res.write(formatSseEvent(event));
    }
    res.end();
  }

  @Post("runs/:runId/cancel")
  @HttpCode(200)
  async cancelRun(
    @Headers("authorization") authHeader: string | undefined,
    @Param("runId") runId: string,
    @Body() body: { conversationId?: string; reason?: string },
  ) {
    const claims = this.authenticate(authHeader);
    if (!body.conversationId) {
      throw new BadRequestException("conversationId is required");
    }
    const event = await this.services.coordinator.cancelRun({
      organisationId: claims.organisationId,
      projectId: claims.projectId,
      conversationId: body.conversationId,
      runId,
      reason: body.reason,
    });
    return { status: "cancelled", event };
  }

  @Post("runs/:runId/surfaces/:surfaceId/actions")
  @HttpCode(200)
  async submitAction(
    @Headers("authorization") authHeader: string | undefined,
    @Param("runId") runId: string,
    @Param("surfaceId") surfaceId: string,
    @Body() rawBody: unknown,
  ) {
    const claims = this.authenticate(authHeader);
    const parsed = submitUiActionRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException("Invalid UI action payload");
    }
    return {
      actionId: randomUUID(),
      runId,
      surfaceId,
      actionName: parsed.data.actionName,
      status: "accepted",
      principalId: claims.sub,
    };
  }
}
