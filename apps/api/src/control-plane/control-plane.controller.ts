import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  NotFoundException,
  Param,
  Post,
  UnauthorizedException,
} from "@nestjs/common";
import { z } from "zod";
import { CONTROL_PLANE_SERVICE } from "../embeds/embeds.controller.js";
import type { ControlPlaneService } from "./control-plane.service.js";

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
export class ControlPlaneController {
  constructor(@Inject(CONTROL_PLANE_SERVICE) private readonly controlPlane: ControlPlaneService) {}

  private requireOrgId(header: string | undefined): string {
    // In production this resolves strictly from Better Auth verified session middleware.
    if (!header?.trim()) {
      throw new UnauthorizedException("Missing authenticated organisation context");
    }
    return header.trim();
  }

  @Get("projects")
  listProjects(@Headers("x-iui-org-id") orgHeader: string | undefined) {
    return { projects: this.controlPlane.listProjects(this.requireOrgId(orgHeader)) };
  }

  @Post("projects")
  createProject(@Headers("x-iui-org-id") orgHeader: string | undefined, @Body() rawBody: unknown) {
    const orgId = this.requireOrgId(orgHeader);
    const parsed = createProjectSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException("Invalid project payload");
    }
    return this.controlPlane.createProject(orgId, parsed.data);
  }

  @Post("projects/:projectId/providers")
  addProvider(
    @Headers("x-iui-org-id") orgHeader: string | undefined,
    @Param("projectId") projectId: string,
    @Body() rawBody: unknown,
  ) {
    const orgId = this.requireOrgId(orgHeader);
    const parsed = addProviderSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException("Invalid provider payload");
    }
    try {
      return this.controlPlane.addProvider(orgId, projectId, parsed.data);
    } catch {
      throw new NotFoundException("Project not found");
    }
  }

  @Post("projects/:projectId/assistants")
  createAssistant(
    @Headers("x-iui-org-id") orgHeader: string | undefined,
    @Param("projectId") projectId: string,
    @Body() rawBody: unknown,
  ) {
    const orgId = this.requireOrgId(orgHeader);
    const parsed = createAssistantSchema.safeParse(rawBody);
    if (!parsed.success) {
      throw new BadRequestException("Invalid assistant payload");
    }
    try {
      return this.controlPlane.createAssistant(orgId, projectId, parsed.data);
    } catch {
      throw new NotFoundException("Project not found");
    }
  }

  @Post("assistants/:assistantId/publish")
  publishAssistant(
    @Headers("x-iui-org-id") orgHeader: string | undefined,
    @Param("assistantId") assistantId: string,
  ) {
    const orgId = this.requireOrgId(orgHeader);
    try {
      return this.controlPlane.publishAssistant(orgId, assistantId);
    } catch {
      throw new NotFoundException("Assistant not found or already published");
    }
  }
}
