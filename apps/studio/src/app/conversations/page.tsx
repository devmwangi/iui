import { StatusBadge } from "@/components/status-badge";
import { SAMPLE_RUNS } from "@/lib/studio-data";

export default function ConversationsPage() {
  return (
    <>
      <header className="flex h-14 items-center border-b border-zinc-200 bg-white px-8">
        <h1 className="text-sm font-semibold text-zinc-950">Conversations & runs</h1>
      </header>

      <div className="mx-auto w-full max-w-5xl px-8 py-8">
        <div className="mb-6">
          <h2 className="text-lg font-semibold tracking-tight text-zinc-950">Execution history</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Sample Slice 1 records showing tool policy enforcement, UI surfaces, and trace IDs.
          </p>
        </div>

        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-500">
                <th scope="col" className="px-4 py-3">
                  Run ID
                </th>
                <th scope="col" className="px-4 py-3">
                  Assistant
                </th>
                <th scope="col" className="px-4 py-3">
                  Tool
                </th>
                <th scope="col" className="px-4 py-3">
                  Status
                </th>
                <th scope="col" className="px-4 py-3">
                  UI surface
                </th>
                <th scope="col" className="px-4 py-3 text-right">
                  Started
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {SAMPLE_RUNS.map((run) => (
                <tr key={run.runId} className="hover:bg-zinc-50">
                  <td className="px-4 py-3.5 font-mono text-xs text-zinc-900">{run.runId}</td>
                  <td className="px-4 py-3.5 text-xs text-zinc-700">{run.assistantName}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-zinc-700">{run.toolName}</td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={run.status} />
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-zinc-500">
                    {run.surfaceType ?? "—"}
                  </td>
                  <td className="px-4 py-3.5 text-right text-xs text-zinc-500 tabular-nums">
                    {run.startedAt}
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
