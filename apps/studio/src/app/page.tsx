import Link from "next/link";
import { Plus } from "lucide-react";
import { StatusBadge } from "@/components/status-badge";
import { INITIAL_ASSISTANTS } from "@/lib/studio-data";

export default function AssistantsPage() {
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
        <div className="mb-6">
          <h2 className="text-lg font-semibold tracking-tight text-zinc-950">
            Deployed assistants
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Each assistant runs on the shared IUI runtime across both Studio embeds and the React
            SDK.
          </p>
        </div>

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
              {INITIAL_ASSISTANTS.map((assistant) => (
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
                  <td className="px-4 py-3.5 font-mono text-xs text-zinc-700">{assistant.model}</td>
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
      </div>
    </>
  );
}
