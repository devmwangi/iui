"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { createStudioAssistant } from "@/lib/api-client";

const DEMO_ORG_ID = "11111111-1111-4111-8111-111111111111";
const DEMO_PROJECT_ID = "22222222-2222-4222-8222-222222222222";

export default function NewAssistantPage() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [model, setModel] = useState("gpt-5-mini");
  const [instructions, setInstructions] = useState("");
  const [enableOrderTool, setEnableOrderTool] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    kind: "success" | "notice";
    text: string;
  } | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setStatusMessage(null);

    const result = await createStudioAssistant(DEMO_PROJECT_ID, DEMO_ORG_ID, {
      name,
      slug,
      model,
      instructions: instructions || "Assist users accurately within authorized tool scope.",
      toolIds: enableOrderTool ? ["lookup_order_status"] : [],
    });

    if (result.ok) {
      setStatusMessage({
        kind: "success",
        text: `Draft "${name}" persisted (id: ${result.data.id}).`,
      });
    } else {
      setStatusMessage({
        kind: "notice",
        text: result.message,
      });
    }
    setSubmitting(false);
  }

  return (
    <>
      <header className="flex h-14 items-center gap-3 border-b border-zinc-200 bg-white px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Assistants
        </Link>
        <span className="text-zinc-300">/</span>
        <h1 className="text-sm font-semibold text-zinc-950">New assistant</h1>
      </header>

      <div className="mx-auto w-full max-w-2xl px-8 py-8">
        <h2 className="text-lg font-semibold tracking-tight text-zinc-950">
          Create draft assistant
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Drafts remain editable until published as an immutable version.
        </p>

        {statusMessage ? (
          <div
            role="status"
            className={`mt-6 rounded-lg border p-4 text-sm ${
              statusMessage.kind === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            {statusMessage.text}
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-5 rounded-lg border border-zinc-200 bg-white p-6"
        >
          <div>
            <label htmlFor="asst-name" className="block text-xs font-medium text-zinc-700">
              Name
            </label>
            <input
              id="asst-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Order Support Assistant"
              className="mt-1.5 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400"
            />
          </div>

          <div>
            <label htmlFor="asst-slug" className="block text-xs font-medium text-zinc-700">
              Slug
            </label>
            <input
              id="asst-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="order-support"
              className="mt-1.5 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-950 placeholder:text-zinc-400"
            />
          </div>

          <div>
            <label htmlFor="asst-model" className="block text-xs font-medium text-zinc-700">
              Model
            </label>
            <select
              id="asst-model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950"
            >
              <option value="gpt-5-mini">gpt-5-mini</option>
              <option value="claude-sonnet-4">claude-sonnet-4</option>
              <option value="gemini-2.5-flash">gemini-2.5-flash</option>
            </select>
            <p className="mt-1 text-xs text-zinc-500">
              Provider API keys are encrypted server-side and never exposed to browsers.
            </p>
          </div>

          <div>
            <label htmlFor="asst-instructions" className="block text-xs font-medium text-zinc-700">
              System instructions
            </label>
            <textarea
              id="asst-instructions"
              rows={4}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Describe the assistant's scope and rules..."
              className="mt-1.5 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400"
            />
          </div>

          <fieldset>
            <legend className="text-xs font-medium text-zinc-700">Authorized tools</legend>
            <label className="mt-2 flex items-start gap-2.5 rounded-md border border-zinc-200 p-3 text-sm">
              <input
                type="checkbox"
                checked={enableOrderTool}
                onChange={(e) => setEnableOrderTool(e.target.checked)}
                className="mt-0.5 rounded border-zinc-300"
              />
              <span>
                <span className="font-mono text-xs font-medium text-zinc-900">
                  lookup_order_status
                </span>
                <span className="block text-xs text-zinc-500">
                  Requires capability <code className="font-mono">orders:read</code> · Zod-validated
                  server-side
                </span>
              </span>
            </label>
          </fieldset>

          <div className="flex items-center justify-end gap-2 border-t border-zinc-200 pt-4">
            <Link
              href="/"
              className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save draft"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
