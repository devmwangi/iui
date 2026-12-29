"use client";

import { useCallback, useState } from "react";
import {
  GenerativeUiProvider,
  GenerativeUiSurface,
  type GenerativeUiAction,
} from "@/components/generative-ui-surface";
import { OPENUI_DEMO_PROGRAMS } from "@/lib/openui-programs";

export default function GalleryPage() {
  const [selectedId, setSelectedId] = useState(OPENUI_DEMO_PROGRAMS[0]!.id);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const active =
    OPENUI_DEMO_PROGRAMS.find((program) => program.id === selectedId) ?? OPENUI_DEMO_PROGRAMS[0]!;

  const handleAction = useCallback((action: GenerativeUiAction) => {
    setActionNotice(`Action "${action.type}"${action.message ? ` — ${action.message}` : ""}`);
  }, []);

  const handleError = useCallback((list: string[]) => {
    setErrors(list);
  }, []);

  return (
    <>
      <header className="flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-8">
        <div>
          <h1 className="text-sm font-semibold text-zinc-950">UI Library</h1>
        </div>
        <span className="font-mono text-[11px] text-zinc-500">
          @openuidev/intelligent-ui-library (MIT)
        </span>
      </header>

      <div className="border-b border-zinc-200 bg-white px-8">
        <nav aria-label="Demo programs" className="-mb-px flex flex-wrap gap-6">
          {OPENUI_DEMO_PROGRAMS.map((program) => (
            <button
              key={program.id}
              type="button"
              onClick={() => {
                setSelectedId(program.id);
                setErrors([]);
                setActionNotice(null);
              }}
              aria-current={program.id === active.id ? "page" : undefined}
              className={`border-b-2 py-3 text-xs font-medium transition-colors ${
                program.id === active.id
                  ? "border-zinc-900 text-zinc-950"
                  : "border-transparent text-zinc-500 hover:text-zinc-900"
              }`}
            >
              {program.title}
            </button>
          ))}
        </nav>
      </div>

      <div className="mx-auto w-full max-w-5xl space-y-5 px-8 py-8">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-950">{active.title}</h2>
          <p className="mt-1 text-sm text-zinc-500">{active.description}</p>
        </div>

        {actionNotice ? (
          <div
            role="status"
            className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 font-mono text-xs text-emerald-900"
          >
            {actionNotice}
          </div>
        ) : null}

        <div className="rounded-xl border border-zinc-200 bg-white p-6">
          <GenerativeUiProvider mode="light">
            <GenerativeUiSurface
              program={active.code}
              isStreaming={false}
              onAction={handleAction}
              onError={handleError}
            />
          </GenerativeUiProvider>
        </div>

        {errors.length > 0 ? (
          <ul className="rounded-md border border-amber-200 bg-amber-50 p-4 font-mono text-xs text-amber-900">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        ) : null}

        <details className="rounded-lg border border-zinc-200 bg-white">
          <summary className="cursor-pointer px-4 py-2.5 text-xs font-medium text-zinc-700 hover:text-zinc-950">
            View OpenUI Lang source
          </summary>
          <pre className="overflow-x-auto border-t border-zinc-200 bg-zinc-50 p-4 font-mono text-[11px] leading-relaxed text-zinc-700">
            <code>{active.code}</code>
          </pre>
        </details>
      </div>
    </>
  );
}
