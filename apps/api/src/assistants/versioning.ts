import { randomBytes } from "node:crypto";

export interface DraftVersionState {
  immutable: boolean;
  instructions: string;
  model: string;
  toolIds: string[];
  appearance: Record<string, unknown>;
}

export function assertVersionMutable(version: Pick<DraftVersionState, "immutable">): void {
  if (version.immutable) {
    throw new Error("Published assistant versions are immutable; create a new draft version.");
  }
}

export function generateEmbedId(): string {
  return `iui_emb_${randomBytes(12).toString("base64url")}`;
}
