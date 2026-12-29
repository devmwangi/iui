import {
  Inject,
  Injectable,
  Optional,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import type { IuiAuth } from "./auth.js";

export const IUI_AUTH = Symbol("IUI_AUTH");

export interface VerifiedSessionContext {
  userId: string;
  organisationId: string;
  role: string;
}

export interface AuthenticatedRequest {
  headers: Record<string, string | string[] | undefined>;
  iuiAuth?: VerifiedSessionContext;
}

function toFetchHeaders(raw: Record<string, string | string[] | undefined>): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") {
      headers.set(key, value);
    } else if (Array.isArray(value)) {
      headers.set(key, value.join(", "));
    }
  }
  return headers;
}

/**
 * Verifies Better Auth sessions on every protected Control Plane route.
 * In production this ALWAYS fails closed — caller-supplied tenant headers
 * such as `x-iui-org-id` are never trusted.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Optional() @Inject(IUI_AUTH) private readonly auth?: IuiAuth) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (this.auth) {
      const session = await this.auth.api.getSession({
        headers: toFetchHeaders(req.headers),
      });
      if (!session?.user?.id) {
        throw new UnauthorizedException("Valid authenticated session required");
      }
      const activeOrgId = (session.session as { activeOrganizationId?: string | null })
        ?.activeOrganizationId;
      if (!activeOrgId) {
        throw new UnauthorizedException("No active organisation selected in session");
      }
      req.iuiAuth = {
        userId: session.user.id,
        organisationId: activeOrgId,
        role: "member",
      };
      return true;
    }

    // Refuse header fallback in production under all circumstances.
    if (process.env.NODE_ENV === "production") {
      throw new UnauthorizedException("Authentication service is not configured");
    }

    if (process.env.IUI_ALLOW_DEV_ORG_HEADER !== "true") {
      throw new UnauthorizedException(
        "Missing verified session. Configure Better Auth or set IUI_ALLOW_DEV_ORG_HEADER=true for local development.",
      );
    }

    const orgHeader = req.headers["x-iui-org-id"];
    const orgId = Array.isArray(orgHeader) ? orgHeader[0] : orgHeader;
    if (!orgId?.trim()) {
      throw new UnauthorizedException("Missing authenticated organisation context");
    }
    req.iuiAuth = {
      userId: "dev-user",
      organisationId: orgId.trim(),
      role: "owner",
    };
    return true;
  }
}

export function requireSessionOrgId(req: AuthenticatedRequest): string {
  const orgId = req.iuiAuth?.organisationId;
  if (!orgId) {
    throw new UnauthorizedException("Missing verified organisation context");
  }
  return orgId;
}
