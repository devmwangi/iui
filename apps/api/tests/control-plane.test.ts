import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ControlPlaneService } from "../src/control-plane/control-plane.service.js";
import { EmbedsController } from "../src/embeds/embeds.controller.js";
import { KeyringCipher } from "../src/security/crypto.js";

const ORG_A = "11111111-1111-4111-8111-111111111111";
const ORG_B = "22222222-2222-4222-8222-222222222222";
const JWT_SECRET = "test-embed-jwt-secret-at-least-32b";

describe("ControlPlaneService & EmbedsController", () => {
  it("encrypts provider secrets, publishes immutably, and exchanges embed session tokens", async () => {
    const cipher = new KeyringCipher("v1", { v1: randomBytes(32).toString("base64") });
    const service = new ControlPlaneService(cipher);
    const embeds = new EmbedsController(service, JWT_SECRET);

    const { project, apiKey } = service.createProject(ORG_A, {
      name: "Commerce Support",
      slug: "commerce-support",
      origins: ["https://app.example.com"],
    });

    const provider = service.addProvider(ORG_A, project.id, {
      name: "OpenAI Prod",
      provider: "openai",
      apiKey: "sk-live-never-exposed",
    });
    expect(JSON.stringify(provider)).not.toContain("sk-live-never-exposed");

    const assistant = service.createAssistant(ORG_A, project.id, {
      name: "Order Support",
      slug: "order-support",
      instructions: "Help with order status.",
      model: "gpt-5-mini",
      providerConnectionId: provider.id,
      toolIds: ["lookup_order_status"],
    });

    const published = service.publishAssistant(ORG_A, assistant.id);
    expect(published.embedId.startsWith("iui_emb_")).toBe(true);

    // Re-publishing the same frozen version must throw
    expect(() => service.publishAssistant(ORG_A, assistant.id)).toThrow();

    // Cross-tenant access must fail
    expect(service.listProjects(ORG_B)).toHaveLength(0);

    // Valid origin exchange returns short-lived token
    const exchanged = await embeds.exchangeSession(apiKey, {
      embedId: published.embedId,
      origin: "https://app.example.com",
      principalId: "visitor_99",
      capabilities: ["orders:read"],
    });
    expect(exchanged.sessionToken.split(".")).toHaveLength(3);

    // Unapproved origin must be denied
    await expect(
      embeds.exchangeSession(apiKey, {
        embedId: published.embedId,
        origin: "https://evil.example.com",
        principalId: "visitor_99",
        capabilities: [],
      }),
    ).rejects.toThrow();
  });
});
