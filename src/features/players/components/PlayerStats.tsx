import type { PlayerStats as PlayerStatsType } from "../utils/playerHelpers";

type PlayerStatsProps = {
  stats: PlayerStatsType;
};

const STAT_ITEMS = [
  {
    key: "total",
    label: "Total players",
    color: "text-white",
  },
  {
    key: "active",
    label: "Active",
    color: "text-emerald-400",
  },
  {
    key: "inactive",
    label: "Inactive",
    color: "text-zinc-300",
  },
  {
    key: "banned",
    label: "Banned",
    color: "text-red-400",
  },
  {
    key: "expired",
    label: "Expired memberships",
    color: "text-amber-400",
  },
] as const;

export default function PlayerStats({ stats }: PlayerStatsProps) {
  return (
    <section
      aria-label="Player statistics"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
    >
      {STAT_ITEMS.map((item) => (
        <div
          key={item.key}
          className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
        >
          <p className="text-xs font-medium text-zinc-500">{item.label}</p>

          <p className={`mt-2 text-2xl font-semibold ${item.color}`}>
            {stats[item.key]}
          </p>
        </div>
      ))}
    </section>
  );
}
