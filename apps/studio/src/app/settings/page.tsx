import { STUDIO_PROJECT } from "@/lib/studio-data";

export default function SettingsPage() {
  return (
    <>
      <header className="flex h-14 items-center border-b border-zinc-200 bg-white px-8">
        <h1 className="text-sm font-semibold text-zinc-950">Settings</h1>
      </header>

      <div className="mx-auto w-full max-w-3xl space-y-6 px-8 py-8">
        <section className="rounded-lg border border-zinc-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-zinc-950">Allowed embed origins</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Embed session exchanges are rejected unless the request origin matches this exact
            allowlist.
          </p>
          <ul className="mt-4 divide-y divide-zinc-200 rounded-md border border-zinc-200">
            {STUDIO_PROJECT.allowedOrigins.map((origin) => (
              <li key={origin} className="px-3.5 py-2.5 font-mono text-xs text-zinc-800">
                {origin}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-zinc-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-zinc-950">Data & security boundary</h2>
          <dl className="mt-4 divide-y divide-zinc-200 text-xs">
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Primary database</dt>
              <dd className="font-mono text-zinc-900">PostgreSQL 18 + pgvector 1.0.0</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Tenant isolation</dt>
              <dd className="font-mono text-zinc-900">RLS (NOBYPASSRLS runtime role)</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Provider secrets</dt>
              <dd className="text-zinc-900">AES-256-GCM server-side (keyVersion rotation)</dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  );
}
