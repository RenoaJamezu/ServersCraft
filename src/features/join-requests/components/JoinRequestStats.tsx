type JoinRequestStatsProps = {
  stats: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
};

export default function JoinRequestStats({ stats }: JoinRequestStatsProps) {
  const items = [
    { label: "Total requests", value: stats.total, color: "text-white" },
    {
      label: "Pending",
      value: stats.pending,
      color: "text-amber-400",
    },
    {
      label: "Approved",
      value: stats.approved,
      color: "text-emerald-400",
    },
    {
      label: "Rejected",
      value: stats.rejected,
      color: "text-red-400",
    },
  ];

  return (
    <section className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
        >
          <p className="text-xs font-medium text-zinc-500">{item.label}</p>
          <p className={`mt-2 text-2xl font-semibold ${item.color}`}>
            {item.value}
          </p>
        </div>
      ))}
    </section>
  );
}
