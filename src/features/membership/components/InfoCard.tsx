import type { LucideIcon } from "lucide-react";

type InfoCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
};

export default function InfoCard({ icon: Icon, label, value }: InfoCardProps) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="flex items-center gap-2 text-zinc-500">
        <Icon size={17} />
        <p className="text-sm">{label}</p>
      </div>
      <p className="mt-3 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}
