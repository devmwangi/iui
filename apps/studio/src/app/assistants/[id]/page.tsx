"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { IuiSurfaceRenderer } from "@iui/sdk-react";
import { CopySnippet } from "@/components/copy-snippet";
import { StatusBadge } from "@/components/status-badge";
import { INITIAL_ASSISTANTS } from "@/lib/studio-data";

type TabId = "config" | "embed" | "preview";

export default function AssistantDetailPage() {
  const assistant = INITIAL_ASSISTANTS[0]!;
  const [activeTab, setActiveTab] = useState<TabId>("config");
  const [actionLog, setActionLog] = useState<string | null>(null);

  const iframeSnippet = `<script
  src="https://your-iui-host/embed.js"
  data-embed-id="${assistant.embedId}"
  data-session-endpoint="/api/iui-session"
  defer
></script>`;

  const reactSnippet = `import { IuiClient } from "@iui/sdk-core";
import { IuiSurfaceRenderer } from "@iui/sdk-react";

const client = new IuiClient({
  baseUrl: "https://your-iui-host",
  getSessionToken: async () => {
    const res = await fetch("/api/iui-session", { method: "POST" });
    const data = await res.json();
    return data.sessionToken;
  },
});`;

  return (
    <>
      <header className="flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Assistants
          </Link>
          <span className="text-zinc-300">/</span>
          <h1 className="text-sm font-semibold text-zinc-950">{assistant.name}</h1>
          <span className="font-mono text-xs text-zinc-500">v{assistant.version}</span>
        </div>
        <StatusBadge status={assistant.status} />
      </header>

      <div className="border-b border-zinc-200 bg-white px-8">
        <nav aria-label="Assistant sections" className="-mb-px flex gap-6">
          {(
            [
              ["config", "Configuration"],
              ["embed", "Embed & SDK"],
              ["preview", "Component preview"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={activeTab === id ? "page" : undefined}
              className={`border-b-2 py-3 text-xs font-medium transition-colors ${
                activeTab === id
                  ? "border-zinc-900 text-zinc-950"
                  : "border-transparent text-zinc-500 hover:text-zinc-900"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      <div className="mx-auto w-full max-w-4xl px-8 py-8">
        {activeTab === "config" ? (
          <dl className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 bg-white text-sm">
            <div className="grid grid-cols-3 gap-4 px-6 py-4">
              <dt className="text-xs font-medium text-zinc-500">Version snapshot</dt>
              <dd className="col-span-2 font-mono text-xs text-zinc-900">
                v{assistant.version} (immutable · {assistant.environment})
              </dd>
            </div>
            <div className="grid grid-cols-3 gap-4 px-6 py-4">
              <dt className="text-xs font-medium text-zinc-500">Provider & model</dt>
              <dd className="col-span-2 text-zinc-900">
                <span className="font-mono text-xs">{assistant.model}</span>
                <span className="ml-2 text-xs text-zinc-500">{assistant.provider}</span>
              </dd>
            </div>
            <div className="grid grid-cols-3 gap-4 px-6 py-4">
              <dt className="text-xs font-medium text-zinc-500">Instructions</dt>
              <dd className="col-span-2 text-sm leading-relaxed text-zinc-700">
                {assistant.instructions}
              </dd>
            </div>
            <div className="grid grid-cols-3 gap-4 px-6 py-4">
              <dt className="text-xs font-medium text-zinc-500">Authorized tools</dt>
              <dd className="col-span-2 flex flex-wrap gap-2">
                {assistant.tools.map((tool) => (
                  <span
                    key={tool}
                    className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-xs text-zinc-800"
                  >
                    {tool}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        ) : null}

        {activeTab === "embed" ? (
          <div className="space-y-6">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">Website embed snippet</h2>
              <p className="mt-1 text-xs text-zinc-500">
                The public embed ID is not a secret. Your backend must exchange an authenticated
                user for a short-lived session token.
              </p>
            </div>
            <CopySnippet label="Script + sandboxed iframe" code={iframeSnippet} />
            <CopySnippet label="React SDK (@iui/sdk-core + @iui/sdk-react)" code={reactSnippet} />
          </div>
        ) : null}

        {activeTab === "preview" ? (
          <div className="space-y-4">
            <p className="text-xs text-zinc-500">
              Rendered through the real schema-validated{" "}
              <code className="font-mono">@iui/sdk-react</code> surface renderer.
            </p>
            <div className="rounded-lg border border-zinc-200 bg-white p-6">
              <IuiSurfaceRenderer
                surface={{
                  surfaceId: "surf_preview_1",
                  catalogVersion: "1.0.0",
                  componentType: "ConfirmationCard",
                  props: {
                    title: "Order ord_1001",
                    description: "In transit — expected arrival tomorrow.",
                    statusLabel: "shipped",
                    actions: [{ actionName: "confirm", label: "Acknowledge", variant: "primary" }],
                  },
                }}
                onAction={(actionName) =>
                  setActionLog(`Dispatched action "${actionName}" (validated client event)`)
                }
              />
            </div>
            {actionLog ? (
              <p className="font-mono text-xs text-emerald-700" role="status">
                {actionLog}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
