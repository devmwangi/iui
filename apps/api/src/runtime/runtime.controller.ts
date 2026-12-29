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
import { lookupOrderStatusTool } from "../tools/demo-tools.js";
import { ToolRegistry } from "../tools/registry.js";
import { InMemoryRunEventStore, RunCoordinator } from "./coordinator.js";
import { formatSseEvent, parseLastEventId } from "./sse.js";
import { verifyEmbedSessionToken, type EmbedSessionClaims } from "../embeds/session.js";

export const RUNTIME_SERVICES = Symbol("RUNTIME_SERVICES");

export interface RuntimeServices {
  eventStore: InMemoryRunEventStore;
  coordinator: RunCoordinator;
  toolRegistry: ToolRegistry;
  embedJwtSecret: string;
}

export function createDefaultRuntimeServices(embedJwtSecret: string): RuntimeServices {
  const eventStore = new InMemoryRunEventStore();
  const coordinator = new RunCoordinator(eventStore);
  const toolRegistry = new ToolRegistry();
  toolRegistry.register(lookupOrderStatusTool);
  return { eventStore, coordinator, toolRegistry, embedJwtSecret };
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
    const base = {
      protocol: IUI_PROTOCOL_VERSION,
      organisationId: claims.organisationId,
      projectId: claims.projectId,
      conversationId,
      runId,
    };

    // Persist deterministic ordered Slice 1 event sequence for SSE delivery & replay
    await this.services.eventStore.append({
      ...base,
      eventId: randomUUID(),
      sequence: 0,
      occurredAt: new Date().toISOString(),
      type: "run.started",
      payload: { assistantVersionId: claims.assistantDeploymentId },
    });

    await this.services.eventStore.append({
      ...base,
      eventId: randomUUID(),
      sequence: 1,
      occurredAt: new Date().toISOString(),
      type: "message.started",
      payload: { messageId, role: "assistant" },
    });

    const receipt = await this.services.toolRegistry.invoke(
      "lookup_order_status",
      { orderId: "ord_1001" },
      {
        organisationId: claims.organisationId,
        projectId: claims.projectId,
        grantedCapabilities: claims.capabilities,
        allowedToolNames: ["lookup_order_status"],
        idempotencyKey: parsed.data.idempotencyKey ?? `${runId}:lookup_order_status`,
        hasExplicitApproval: false,
      },
    );

    if (receipt.status === "completed" && receipt.output) {
      await this.services.eventStore.append({
        ...base,
        eventId: randomUUID(),
        sequence: 2,
        occurredAt: new Date().toISOString(),
        type: "tool.call.completed",
        payload: {
          toolCallId: randomUUID(),
          toolName: "lookup_order_status",
          result: receipt.output,
        },
      });
      await this.services.eventStore.append({
        ...base,
        eventId: randomUUID(),
        sequence: 3,
        occurredAt: new Date().toISOString(),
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
    } else {
      await this.services.eventStore.append({
        ...base,
        eventId: randomUUID(),
        sequence: 2,
        occurredAt: new Date().toISOString(),
        type: "tool.call.failed",
        payload: {
          toolCallId: randomUUID(),
          toolName: "lookup_order_status",
          code: receipt.errorCode ?? "TOOL_POLICY_DENIED",
          message: receipt.errorMessage ?? "Tool execution denied",
        },
      });
    }

    const replyText =
      receipt.status === "completed" && receipt.output
        ? `Order ${String(receipt.output.orderId)} is ${String(receipt.output.status)}.`
        : "I could not access order details due to missing permissions.";

    await this.services.eventStore.append({
      ...base,
      eventId: randomUUID(),
      sequence: 4,
      occurredAt: new Date().toISOString(),
      type: "message.delta",
      payload: { messageId, text: replyText },
    });

    await this.services.eventStore.append({
      ...base,
      eventId: randomUUID(),
      sequence: 5,
      occurredAt: new Date().toISOString(),
      type: "message.completed",
      payload: { messageId, text: replyText },
    });

    await this.services.eventStore.append({
      ...base,
      eventId: randomUUID(),
      sequence: 6,
      occurredAt: new Date().toISOString(),
      type: "run.completed",
      payload: { finishReason: "stop" },
    });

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
