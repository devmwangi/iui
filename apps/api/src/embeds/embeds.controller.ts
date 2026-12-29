import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Headers,
  Inject,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import { embedSessionExchangeRequestSchema } from "@iui/contracts";
import type { ControlPlaneStore } from "../control-plane/control-plane.service.js";
import { mintEmbedSessionToken } from "./session.js";

export const CONTROL_PLANE_SERVICE = Symbol("CONTROL_PLANE_SERVICE");
export const EMBED_JWT_SECRET = Symbol("EMBED_JWT_SECRET");

@Controller("v1/embeds")
export class EmbedsController {
  constructor(
    @Inject(CONTROL_PLANE_SERVICE) private readonly controlPlane: ControlPlaneStore,
    @Inject(EMBED_JWT_SECRET) private readonly jwtSecret: string,
  ) {}

  @Post("session")
  async exchangeSession(
    @Headers("x-iui-api-key") apiKey: string | undefined,
    @Body() rawBody: unknown,
  ) {
    if (!apiKey) {
      throw new UnauthorizedException("Missing x-iui-api-key header");
    }

    const parsed = embedSessionExchangeRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException("Invalid session exchange payload");
    }

    const resolved = await this.controlPlane.resolveEmbedExchange(parsed.data.embedId, apiKey);
    if (!resolved) {
      throw new UnauthorizedException("Invalid embed ID or project API key");
    }

    try {
      const minted = mintEmbedSessionToken(
        {
          principalId: parsed.data.principalId,
          organisationId: resolved.organisationId,
          projectId: resolved.projectId,
          assistantDeploymentId: resolved.assistantDeploymentId,
          origin: parsed.data.origin,
          allowedOrigins: resolved.allowedOrigins,
          capabilities: parsed.data.capabilities,
        },
        this.jwtSecret,
      );

      return {
        sessionToken: minted.token,
        expiresAt: minted.expiresAt,
        assistantDeploymentId: resolved.assistantDeploymentId,
      };
    } catch (err) {
      if (err instanceof Error && err.message === "ORIGIN_DENIED") {
        throw new ForbiddenException("Origin is not allowlisted for this project");
      }
      throw err;
    }
  }
}
