
import type { LucideIcon } from "lucide-react";

type PaymentStatCardProps = {
  label: string;
  value: number;
  icon: LucideIcon;
  iconClassName: string;
};

export default function PaymentStatCard({
  label,
  value,
  icon: Icon,
  iconClassName,
}: PaymentStatCardProps) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 text-sm font-medium text-zinc-400">{label}</p>

        <div
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950/50"
        >
          <Icon size={17} className={iconClassName} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-semibold tabular-nums tracking-tight text-zinc-100">
        {value.toLocaleString()}
      </p>
    </div>
  );
}
