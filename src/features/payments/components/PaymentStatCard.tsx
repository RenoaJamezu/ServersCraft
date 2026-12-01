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
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-400">{label}</p>
        <Icon size={18} className={iconClassName} />
      </div>

      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}
