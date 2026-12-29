import { describe, expect, it } from "vitest";
import { validateIncomingPostMessage } from "../src/embeds/post-message.js";
import { mintEmbedSessionToken, verifyEmbedSessionToken } from "../src/embeds/session.js";

const SECRET = "super-secret-embed-signing-key-32b";

describe("embed session tokens", () => {
  it("mints and verifies a valid scoped token", () => {
    const now = 1_798_540_000;
    const { token } = mintEmbedSessionToken(
      {
        principalId: "user_42",
        organisationId: "11111111-1111-4111-8111-111111111111",
        projectId: "22222222-2222-4222-8222-222222222222",
        assistantDeploymentId: "33333333-3333-4333-8333-333333333333",
        origin: "https://app.example.com/",
        allowedOrigins: ["https://app.example.com"],
        capabilities: ["orders:read"],
        ttlSeconds: 300,
        nowSeconds: now,
      },
      SECRET,
    );

    const verified = verifyEmbedSessionToken(token, SECRET, {
      expectedOrigin: "https://app.example.com",
      nowSeconds: now + 60,
    });
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.claims.sub).toBe("user_42");
      expect(verified.claims.capabilities).toEqual(["orders:read"]);
    }
  });

  it("rejects unapproved origin during minting", () => {
    expect(() =>
      mintEmbedSessionToken(
        {
          principalId: "user_42",
          organisationId: "11111111-1111-4111-8111-111111111111",
          projectId: "22222222-2222-4222-8222-222222222222",
          assistantDeploymentId: "33333333-3333-4333-8333-333333333333",
          origin: "https://evil.example.com",
          allowedOrigins: ["https://app.example.com"],
          capabilities: [],
        },
        SECRET,
      ),
    ).toThrow("ORIGIN_DENIED");
  });

  it("rejects expired or wrong-origin tokens", () => {
    const now = 1_798_540_000;
    const { token } = mintEmbedSessionToken(
      {
        principalId: "user_42",
        organisationId: "11111111-1111-4111-8111-111111111111",
        projectId: "22222222-2222-4222-8222-222222222222",
        assistantDeploymentId: "33333333-3333-4333-8333-333333333333",
        origin: "https://app.example.com",
        allowedOrigins: ["https://app.example.com"],
        capabilities: [],
        ttlSeconds: 60,
        nowSeconds: now,
      },
      SECRET,
    );

    const expired = verifyEmbedSessionToken(token, SECRET, { nowSeconds: now + 61 });
    expect(expired.ok).toBe(false);

    const wrongOrigin = verifyEmbedSessionToken(token, SECRET, {
      expectedOrigin: "https://other.example.com",
      nowSeconds: now + 10,
    });
    expect(wrongOrigin.ok).toBe(false);
    if (!wrongOrigin.ok) {
      expect(wrongOrigin.code).toBe("ORIGIN_DENIED");
    }
  });
});

describe("validateIncomingPostMessage", () => {
  it("accepts valid origin, schema, and nonce", () => {
    const result = validateIncomingPostMessage({
      origin: "https://app.example.com",
      allowedOrigin: "https://app.example.com",
      expectedNonce: "nonce_12345678",
      data: {
        protocol: "iui-embed/1",
        nonce: "nonce_12345678",
        type: "resize",
        height: 480,
      },
    });
    expect(result.ok).toBe(true);
  });

  it("rejects mismatched origin, wrong nonce, and unknown message type", () => {
    expect(
      validateIncomingPostMessage({
        origin: "https://evil.example.com",
        allowedOrigin: "https://app.example.com",
        expectedNonce: "nonce_12345678",
        data: { protocol: "iui-embed/1", nonce: "nonce_12345678", type: "ready" },
      }).ok,
    ).toBe(false);

    expect(
      validateIncomingPostMessage({
        origin: "https://app.example.com",
        allowedOrigin: "https://app.example.com",
        expectedNonce: "nonce_12345678",
        data: { protocol: "iui-embed/1", nonce: "wrong_nonce", type: "ready" },
      }).ok,
    ).toBe(false);

    expect(
      validateIncomingPostMessage({
        origin: "https://app.example.com",
        allowedOrigin: "https://app.example.com",
        expectedNonce: "nonce_12345678",
        data: { protocol: "iui-embed/1", nonce: "nonce_12345678", type: "eval_js" },
      }).ok,
    ).toBe(false);
  });
});
