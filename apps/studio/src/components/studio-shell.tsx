"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, LayoutGrid, MessageSquareText, Settings } from "lucide-react";
import { STUDIO_PROJECT } from "@/lib/studio-data";

const NAV_ITEMS = [
  { href: "/", label: "Assistants", icon: Bot },
  { href: "/gallery", label: "UI Library", icon: LayoutGrid },
  { href: "/conversations", label: "Conversations", icon: MessageSquareText },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function StudioShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-[#fafafa] text-zinc-950">
      <aside className="flex w-60 shrink-0 flex-col border-r border-zinc-200 bg-white">
        <div className="flex h-14 items-center gap-2 border-b border-zinc-200 px-5">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-900 text-xs font-semibold text-white">
            I
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-950">IUI Studio</span>
        </div>

        <div className="border-b border-zinc-200 px-5 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Workspace
          </p>
          <p className="mt-0.5 truncate text-sm font-medium text-zinc-900">
            {STUDIO_PROJECT.organisationName}
          </p>
          <p className="truncate text-xs text-zinc-500">{STUDIO_PROJECT.projectName}</p>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 space-y-0.5 p-3">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/assistants")
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-zinc-100 text-zinc-950"
                    : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-zinc-200 px-5 py-3 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            Local preview mode
          </span>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">{children}</main>
    </div>
  );
}
