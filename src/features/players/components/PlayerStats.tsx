import type { PlayerStats as PlayerStatsType } from "../utils/playerHelpers";

type PlayerStatsProps = {
  stats: PlayerStatsType;
};

export default function PlayerStats({ stats }: PlayerStatsProps) {
  const items = [
    {
      label: "Total players",
      value: stats.total,
      color: "text-white",
    },
    {
      label: "Active",
      value: stats.active,
      color: "text-emerald-400",
    },
    {
      label: "Inactive",
      value: stats.inactive,
      color: "text-zinc-300",
    },
    {
      label: "Banned",
      value: stats.banned,
      color: "text-red-400",
    },
    {
      label: "Expired memberships",
      value: stats.expired,
      color: "text-amber-400",
    },
  ];

  return (
    <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
