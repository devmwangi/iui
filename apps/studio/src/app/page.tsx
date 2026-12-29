"use client";

import Link from "next/link";
import { useState } from "react";
import { Bot, Plus, Search, X } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { INITIAL_ASSISTANTS } from "@/lib/studio-data";

export default function AssistantsPage() {
  const [query, setQuery] = useState("");
  const [showBanner, setShowBanner] = useState(true);

  const filtered = INITIAL_ASSISTANTS.filter((assistant) => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return true;
    }
    return (
      assistant.name.toLowerCase().includes(q) ||
      assistant.slug.toLowerCase().includes(q) ||
      assistant.model.toLowerCase().includes(q)
    );
  });

  return (
    <>
      <header className="flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-8">
        <div>
          <h1 className="text-sm font-semibold text-zinc-950">Assistants</h1>
        </div>
        <Link
          href="/assistants/new"
          className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New assistant
        </Link>
      </header>

      <div className="mx-auto w-full max-w-5xl px-8 py-8">
        {showBanner ? (
          <div className="mb-6 flex items-center justify-between gap-4 rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs text-zinc-700">
            <p>
              <span className="font-medium text-zinc-900">IUI Runtime ready:</span> Open{" "}
              <Link
                href="/assistants/asst_order_support"
                className="font-medium text-zinc-950 underline underline-offset-2"
              >
                Order Support Assistant
              </Link>{" "}
              to test live Gemini + OpenUI Lang streaming, or browse the{" "}
              <Link
                href="/gallery"
                className="font-medium text-zinc-950 underline underline-offset-2"
              >
                UI Library
              </Link>
              .
            </p>
            <button
              type="button"
              onClick={() => setShowBanner(false)}
              aria-label="Dismiss banner"
              className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-200/60 hover:text-zinc-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-zinc-950">
              Deployed assistants
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Each assistant runs on the shared IUI runtime across both Studio embeds and the React
              SDK.
            </p>
          </div>

          <div className="relative w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter assistants..."
              aria-label="Filter assistants"
              className="w-full rounded-md border border-zinc-200 bg-white py-1.5 pl-8 pr-3 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500">
                  <th scope="col" className="px-4 py-3">
                    Name
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Version
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Model
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Tools
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Updated
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {filtered.map((assistant) => (
                  <tr key={assistant.id} className="transition-colors hover:bg-zinc-50">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/assistants/${assistant.id}`}
                        className="font-medium text-zinc-950 hover:underline"
                      >
                        {assistant.name}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-zinc-500">{assistant.slug}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={assistant.status} />
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-zinc-700 tabular-nums">
                      v{assistant.version}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-zinc-700">
                      {assistant.model}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-zinc-700 tabular-nums">
                      {assistant.tools.length}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs text-zinc-500 tabular-nums">
                      {assistant.updatedAt}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-600">
              <Bot className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-zinc-950">No matching assistants</h3>
            <p className="mt-1 max-w-sm text-xs text-zinc-500">
              {query
                ? `No assistants matched "${query}". Try a different filter or create a new assistant.`
                : "Create your first assistant to configure models, authorized tools, and interactive UI surfaces."}
            </p>
            <div className="mt-5 flex items-center gap-2">
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Clear filter
                </button>
              ) : null}
              <Link
                href="/assistants/new"
                className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                New assistant
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
