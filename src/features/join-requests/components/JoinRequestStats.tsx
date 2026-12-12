
type JoinRequestStatsProps = {
  stats: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
};

const STAT_ITEMS = [
  { key: "total", label: "Total requests", color: "text-white" },
  { key: "pending", label: "Pending", color: "text-amber-400" },
  { key: "approved", label: "Approved", color: "text-emerald-400" },
  { key: "rejected", label: "Rejected", color: "text-red-400" },
] as const;

export default function JoinRequestStats({ stats }: JoinRequestStatsProps) {
  return (
    <section
      aria-label="Join request statistics"
      className="grid grid-cols-2 gap-3 lg:grid-cols-4"
    >
      {STAT_ITEMS.map((item) => (
        <div
          key={item.key}
          className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
        >
          <p className="text-xs font-medium text-zinc-500">{item.label}</p>
          <p
            className={`mt-2 text-2xl font-semibold tabular-nums ${item.color}`}
          >
            {stats[item.key]}
          </p>
        </div>
      ))}
    </section>
  );
}
