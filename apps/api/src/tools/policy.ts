export interface ToolPolicyInput {
  principalOrganisationId: string;
  principalProjectId: string;
  grantedCapabilities: readonly string[];
  tool: {
    organisationId: string;
    projectId: string;
    name: string;
    requiredCapability: string;
    requiresApproval: boolean;
    allowedInAssistantVersion: boolean;
  };
  hasExplicitApproval: boolean;
}

export type ToolPolicyDecision =
  | { allowed: true; status: "authorized" }
  | { allowed: false; status: "approval_required"; reason: string }
  | {
      allowed: false;
      status: "denied";
      code: "TENANT_MISMATCH" | "TOOL_POLICY_DENIED";
      reason: string;
    };

/**
 * Deterministic server-side tool authorization policy.
 * Never delegates permission checks to LLM prompts or client-supplied claims.
 */
export function evaluateToolPolicy(input: ToolPolicyInput): ToolPolicyDecision {
  if (
    input.principalOrganisationId !== input.tool.organisationId ||
    input.principalProjectId !== input.tool.projectId
  ) {
    return {
      allowed: false,
      status: "denied",
      code: "TENANT_MISMATCH",
      reason: "Tool does not belong to active organisation/project scope",
    };
  }

  if (!input.tool.allowedInAssistantVersion) {
    return {
      allowed: false,
      status: "denied",
      code: "TOOL_POLICY_DENIED",
      reason: `Tool "${input.tool.name}" is not allowlisted on this assistant version`,
    };
  }

  if (!input.grantedCapabilities.includes(input.tool.requiredCapability)) {
    return {
      allowed: false,
      status: "denied",
      code: "TOOL_POLICY_DENIED",
      reason: `Missing required capability "${input.tool.requiredCapability}"`,
    };
  }

  if (input.tool.requiresApproval && !input.hasExplicitApproval) {
    return {
      allowed: false,
      status: "approval_required",
      reason: `Tool "${input.tool.name}" requires explicit human approval`,
    };
  }

  return { allowed: true, status: "authorized" };
}
