import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runInit } from "../src/index.js";

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("@iui/cli", () => {
  it("scaffolds config, env example, and React component without overwriting existing files", () => {
    const dir = mkdtempSync(join(tmpdir(), "iui-cli-test-"));
    tempDirs.push(dir);

    const first = runInit(dir);
    expect(first).toEqual(["iui.config.json", ".env.iui.example", "IuiAssistant.tsx"]);
    expect(readFileSync(join(dir, "IuiAssistant.tsx"), "utf8")).toContain("@iui/sdk-react");

    const second = runInit(dir);
    expect(second).toEqual([]);

    const forced = runInit(dir, true);
    expect(forced).toEqual(["iui.config.json", ".env.iui.example", "IuiAssistant.tsx"]);
  });
});
