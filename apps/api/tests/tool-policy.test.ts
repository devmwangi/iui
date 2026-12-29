import { describe, expect, it } from "vitest";
import { evaluateToolPolicy } from "../src/tools/policy.js";

const ORG_A = "11111111-1111-4111-8111-111111111111";
const ORG_B = "22222222-2222-4222-8222-222222222222";
const PROJ_1 = "33333333-3333-4333-8333-333333333333";

describe("evaluateToolPolicy", () => {
  it("denies cross-tenant tool access", () => {
    const decision = evaluateToolPolicy({
      principalOrganisationId: ORG_A,
      principalProjectId: PROJ_1,
      grantedCapabilities: ["orders:read"],
      tool: {
        organisationId: ORG_B,
        projectId: PROJ_1,
        name: "lookup_order",
        requiredCapability: "orders:read",
        requiresApproval: false,
        allowedInAssistantVersion: true,
      },
      hasExplicitApproval: false,
    });
    expect(decision.allowed).toBe(false);
    if (!decision.allowed && decision.status === "denied") {
      expect(decision.code).toBe("TENANT_MISMATCH");
    }
  });

  it("requires approval when tool is marked consequential", () => {
    const decision = evaluateToolPolicy({
      principalOrganisationId: ORG_A,
      principalProjectId: PROJ_1,
      grantedCapabilities: ["orders:refund"],
      tool: {
        organisationId: ORG_A,
        projectId: PROJ_1,
        name: "refund_order",
        requiredCapability: "orders:refund",
        requiresApproval: true,
        allowedInAssistantVersion: true,
      },
      hasExplicitApproval: false,
    });
    expect(decision.allowed).toBe(false);
    expect(decision.status).toBe("approval_required");
  });

  it("allows authorized, allowlisted tool call", () => {
    const decision = evaluateToolPolicy({
      principalOrganisationId: ORG_A,
      principalProjectId: PROJ_1,
      grantedCapabilities: ["orders:read"],
      tool: {
        organisationId: ORG_A,
        projectId: PROJ_1,
        name: "lookup_order",
        requiredCapability: "orders:read",
        requiresApproval: false,
        allowedInAssistantVersion: true,
      },
      hasExplicitApproval: false,
    });
    expect(decision).toEqual({ allowed: true, status: "authorized" });
  });
});
