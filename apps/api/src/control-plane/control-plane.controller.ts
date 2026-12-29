import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  NotFoundException,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { z } from "zod";
import { CONTROL_PLANE_SERVICE } from "../embeds/embeds.controller.js";
import {
  AuthGuard,
  requireSessionOrgId,
  type AuthenticatedRequest,
} from "../identity/auth.guard.js";
import type { ControlPlaneStore } from "./control-plane.service.js";

const createProjectSchema = z
  .object({
    name: z.string().min(1).max(120),
    slug: z.string().min(1).max(64),
    origins: z.array(z.string().min(1).max(256)).default([]),
  })
  .strict();

const addProviderSchema = z
  .object({
    name: z.string().min(1).max(120),
    provider: z.string().min(1).max(64),
    apiKey: z.string().min(1).max(512),
  })
  .strict();

const createAssistantSchema = z
  .object({
    name: z.string().min(1).max(120),
    slug: z.string().min(1).max(64),
    instructions: z.string().min(1).max(8_000),
    model: z.string().min(1).max(128),
    providerConnectionId: z.string().min(1).optional(),
    toolIds: z.array(z.string()).default([]),
  })
  .strict();

@Controller("v1")
@UseGuards(AuthGuard)
export class ControlPlaneController {
  constructor(@Inject(CONTROL_PLANE_SERVICE) private readonly controlPlane: ControlPlaneStore) {}

  @Get("projects")
  async listProjects(@Req() req: AuthenticatedRequest) {
    const orgId = requireSessionOrgId(req);
    return { projects: await this.controlPlane.listProjects(orgId) };
  }

  @Post("projects")
  async createProject(@Req() req: AuthenticatedRequest, @Body() rawBody: unknown) {
    const orgId = requireSessionOrgId(req);
    const parsed = createProjectSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException("Invalid project payload");
    }
    return this.controlPlane.createProject(orgId, parsed.data);
  }

  @Post("projects/:projectId/providers")
  async addProvider(
    @Req() req: AuthenticatedRequest,
    @Param("projectId") projectId: string,
    @Body() rawBody: unknown,
  ) {
    const orgId = requireSessionOrgId(req);
    const parsed = addProviderSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException("Invalid provider payload");
    }
    try {
      return await this.controlPlane.addProvider(orgId, projectId, parsed.data);
    } catch {
      throw new NotFoundException("Project not found");
    }
  }

  @Post("projects/:projectId/assistants")
  async createAssistant(
    @Req() req: AuthenticatedRequest,
    @Param("projectId") projectId: string,
    @Body() rawBody: unknown,
  ) {
    const orgId = requireSessionOrgId(req);
    const parsed = createAssistantSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException("Invalid assistant payload");
    }
    try {
      return await this.controlPlane.createAssistant(orgId, projectId, parsed.data);
    } catch {
      throw new NotFoundException("Project not found");
    }
  }

  @Post("assistants/:assistantId/publish")
  async publishAssistant(
    @Req() req: AuthenticatedRequest,
    @Param("assistantId") assistantId: string,
  ) {
    const orgId = requireSessionOrgId(req);
    try {
      return await this.controlPlane.publishAssistant(orgId, assistantId);
    } catch {
      throw new NotFoundException("Assistant not found or already published");
    }
  }
}
