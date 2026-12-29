type StatusVariant = "published" | "draft" | "completed" | "denied" | "failed";

const STYLES: Record<StatusVariant, { dot: string; text: string; label: string }> = {
  published: { dot: "bg-emerald-500", text: "text-zinc-900", label: "Published" },
  draft: { dot: "bg-amber-500", text: "text-zinc-700", label: "Draft" },
  completed: { dot: "bg-emerald-500", text: "text-zinc-900", label: "Completed" },
  denied: { dot: "bg-amber-500", text: "text-zinc-700", label: "Denied" },
  failed: { dot: "bg-red-500", text: "text-zinc-700", label: "Failed" },
};

export function StatusBadge({ status }: { status: StatusVariant }) {
  const style = STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${style.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {style.label}
    </span>
  );
}
