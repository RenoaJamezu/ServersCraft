import type { LucideIcon } from "lucide-react";

type InfoCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
};

export default function InfoCard({ icon: Icon, label, value }: InfoCardProps) {
  return (
    <article className="flex min-w-0 items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800/70 text-zinc-400">
        <Icon size={17} aria-hidden="true" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-zinc-500">{label}</p>
        <p className="mt-1 truncate text-sm font-semibold text-zinc-100">
          {value}
        </p>
      </div>
    </article>
  );
}
