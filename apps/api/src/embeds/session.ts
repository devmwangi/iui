import { createHmac, timingSafeEqual } from "node:crypto";

export const EMBED_TOKEN_ISSUER = "iui-runtime";
export const EMBED_TOKEN_AUDIENCE = "iui-embed";
export const DEFAULT_EMBED_TTL_SECONDS = 900; // 15 minutes

export interface EmbedSessionClaims {
  iss: string;
  aud: string;
  sub: string;
  organisationId: string;
  projectId: string;
  assistantDeploymentId: string;
  origin: string;
  capabilities: string[];
  iat: number;
  exp: number;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data, "utf8").digest("base64url");
}

export function isOriginAllowed(origin: string, allowedOrigins: readonly string[]): boolean {
  const normalized = origin.replace(/\/+$/, "").toLowerCase();
  return allowedOrigins.some((entry) => entry.replace(/\/+$/, "").toLowerCase() === normalized);
}

/**
 * Mints a short-lived, audience- and origin-scoped embed session token.
 * Signed with HS256 using server-only IUI_EMBED_JWT_SECRET.
 */
export function mintEmbedSessionToken(
  params: {
    principalId: string;
    organisationId: string;
    projectId: string;
    assistantDeploymentId: string;
    origin: string;
    allowedOrigins: readonly string[];
    capabilities: string[];
    ttlSeconds?: number;
    nowSeconds?: number;
  },
  secret: string,
): { token: string; expiresAt: string; claims: EmbedSessionClaims } {
  if (!isOriginAllowed(params.origin, params.allowedOrigins)) {
    throw new Error("ORIGIN_DENIED");
  }

  const now = params.nowSeconds ?? Math.floor(Date.now() / 1000);
  const ttl = params.ttlSeconds ?? DEFAULT_EMBED_TTL_SECONDS;
  const claims: EmbedSessionClaims = {
    iss: EMBED_TOKEN_ISSUER,
    aud: EMBED_TOKEN_AUDIENCE,
    sub: params.principalId,
    organisationId: params.organisationId,
    projectId: params.projectId,
    assistantDeploymentId: params.assistantDeploymentId,
    origin: params.origin.replace(/\/+$/, ""),
    capabilities: [...params.capabilities],
    iat: now,
    exp: now + ttl,
  };

  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64UrlEncode(JSON.stringify(claims));
  const signature = sign(`${header}.${payload}`, secret);

  return {
    token: `${header}.${payload}.${signature}`,
    expiresAt: new Date(claims.exp * 1000).toISOString(),
    claims,
  };
}

export type VerifyEmbedTokenResult =
  | { ok: true; claims: EmbedSessionClaims }
  | { ok: false; code: "UNAUTHORIZED" | "ORIGIN_DENIED"; reason: string };

export function verifyEmbedSessionToken(
  token: string,
  secret: string,
  options: { expectedOrigin?: string; nowSeconds?: number } = {},
): VerifyEmbedTokenResult {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return { ok: false, code: "UNAUTHORIZED", reason: "Malformed session token" };
  }

  const [header, payload, providedSig] = parts as [string, string, string];
  const expectedSig = sign(`${header}.${payload}`, secret);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.byteLength !== expectedBuf.byteLength ||
    !timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { ok: false, code: "UNAUTHORIZED", reason: "Invalid token signature" };
  }

  let claims: EmbedSessionClaims;
  try {
    claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as EmbedSessionClaims;
  } catch {
    return { ok: false, code: "UNAUTHORIZED", reason: "Invalid token payload" };
  }

  const now = options.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (claims.iss !== EMBED_TOKEN_ISSUER || claims.aud !== EMBED_TOKEN_AUDIENCE) {
    return { ok: false, code: "UNAUTHORIZED", reason: "Invalid token issuer or audience" };
  }

  if (claims.exp <= now) {
    return { ok: false, code: "UNAUTHORIZED", reason: "Session token expired" };
  }

  if (
    options.expectedOrigin &&
    claims.origin.replace(/\/+$/, "").toLowerCase() !==
      options.expectedOrigin.replace(/\/+$/, "").toLowerCase()
  ) {
    return { ok: false, code: "ORIGIN_DENIED", reason: "Origin mismatch" };
  }

  return { ok: true, claims };
}
