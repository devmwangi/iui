#!/usr/bin/env node
import { execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const USAGE = `
@iui/cli — IUI Intelligent UI Platform CLI

Usage:
  iui init [--force]   Scaffold iui.config.json, .env.iui.example, and IuiAssistant.tsx
  iui doctor           Verify Node version, Docker, env configuration, and API health
  iui --help           Show this help message
`.trim();

const ENV_TEMPLATE = `# IUI Client / Self-hosted Configuration
IUI_API_URL=http://localhost:4000
IUI_EMBED_ID=emb_replace_me
IUI_PROJECT_API_KEY=iui_pk_replace_me
`;

const CONFIG_TEMPLATE = JSON.stringify(
  {
    apiUrl: "http://localhost:4000",
    embedId: "emb_replace_me",
    sdk: {
      react: true,
    },
  },
  null,
  2,
);

const COMPONENT_TEMPLATE = `import { IuiSurfaceRenderer } from "@iui/sdk-react";
import type { UiSurfacePayload } from "@iui/ui-catalog";

export interface IuiAssistantProps {
  surface: UiSurfacePayload;
  onAction: (actionName: string, payload: Record<string, unknown>) => void;
}

export function IuiAssistant({ surface, onAction }: IuiAssistantProps) {
  return <IuiSurfaceRenderer surface={surface} onAction={onAction} />;
}
`;

export function runInit(targetDir: string, force = false): string[] {
  const written: string[] = [];
  const files: Array<[string, string]> = [
    ["iui.config.json", CONFIG_TEMPLATE + "\n"],
    [".env.iui.example", ENV_TEMPLATE],
    ["IuiAssistant.tsx", COMPONENT_TEMPLATE],
  ];

  for (const [name, content] of files) {
    const dest = resolve(targetDir, name);
    if (existsSync(dest) && !force) {
      console.log(`skip  ${name} (already exists; pass --force to overwrite)`);
      continue;
    }
    writeFileSync(dest, content, "utf8");
    written.push(name);
    console.log(`write ${name}`);
  }
  return written;
}

export interface DoctorCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export async function runDoctor(targetDir: string): Promise<DoctorCheck[]> {
  const checks: DoctorCheck[] = [];

  const major = Number(process.versions.node.split(".")[0]);
  checks.push({
    label: "Node.js >= 22",
    ok: major >= 22,
    detail: `v${process.versions.node}`,
  });

  try {
    const dockerVer = execSync("docker --version", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    checks.push({ label: "Docker CLI", ok: true, detail: dockerVer });
  } catch {
    checks.push({
      label: "Docker CLI",
      ok: false,
      detail: "not found on PATH (optional for SDK-only apps)",
    });
  }

  const envPath = resolve(targetDir, ".env");
  if (existsSync(envPath)) {
    const envContent = readFileSync(envPath, "utf8");
    const required = [
      "DATABASE_URL",
      "BETTER_AUTH_SECRET",
      "IUI_EMBED_JWT_SECRET",
      "IUI_ENCRYPTION_KEY_V1",
    ];
    const missing = required.filter((key) => !new RegExp(`^${key}=.+`, "m").test(envContent));
    checks.push({
      label: ".env required keys",
      ok: missing.length === 0,
      detail: missing.length === 0 ? "all present" : `missing: ${missing.join(", ")}`,
    });
  } else {
    checks.push({
      label: ".env file",
      ok: false,
      detail: "not found in current directory",
    });
  }

  const apiUrl = process.env.IUI_API_URL ?? "http://localhost:4000";
  try {
    const res = await fetch(`${apiUrl.replace(/\/$/, "")}/health`, {
      signal: AbortSignal.timeout(2000),
    });
    checks.push({
      label: `API health (${apiUrl}/health)`,
      ok: res.ok,
      detail: `HTTP ${res.status}`,
    });
  } catch {
    checks.push({
      label: `API health (${apiUrl}/health)`,
      ok: false,
      detail: "unreachable (start API with docker compose or pnpm --filter @iui/api start)",
    });
  }

  return checks;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === "--help" || cmd === "-h") {
    console.log(USAGE);
    return;
  }

  if (cmd === "init") {
    const force = args.includes("--force");
    runInit(process.cwd(), force);
    console.log(
      "\nNext step: pnpm add @iui/sdk-react @iui/sdk-core @iui/ui-catalog @iui/contracts",
    );
    return;
  }

  if (cmd === "doctor") {
    const checks = await runDoctor(process.cwd());
    for (const check of checks) {
      const icon = check.ok ? "PASS" : "WARN";
      console.log(`[${icon}] ${check.label}: ${check.detail}`);
    }
    if (!checks[0]?.ok) {
      process.exitCode = 1;
    }
    return;
  }

  console.error(`Unknown command: ${cmd}\n\n${USAGE}`);
  process.exitCode = 1;
}

const isEntrypoint =
  process.argv[1] !== undefined && resolve(process.argv[1]).endsWith("dist\\index.js")
    ? true
    : process.argv[1] !== undefined && resolve(process.argv[1]).endsWith("dist/index.js");

if (isEntrypoint) {
  void main();
}
