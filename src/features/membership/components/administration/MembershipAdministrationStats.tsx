import { Ban, CheckCircle2, UserRound, XCircle } from "lucide-react";

type MembershipAdministrationStatsProps = {
  stats: {
    total: number;
    active: number;
    inactive: number;
    banned: number;
  };
};

export default function MembershipAdministrationStats({
  stats,
}: MembershipAdministrationStatsProps) {
  const items = [
    {
      label: "Total players",
      value: stats.total,
      icon: UserRound,
      iconClassName: "text-zinc-300",
    },
    {
      label: "Active accounts",
      value: stats.active,
      icon: CheckCircle2,
      iconClassName: "text-emerald-400",
    },
    {
      label: "Inactive accounts",
      value: stats.inactive,
      icon: XCircle,
      iconClassName: "text-amber-400",
    },
    {
      label: "Banned accounts",
      value: stats.banned,
      icon: Ban,
      iconClassName: "text-red-400",
    },
  ];

  return (
    <section
      aria-label="Player account statistics"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {items.map((item) => {
        const Icon = item.icon;

        return (
          <div
            key={item.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-zinc-500">{item.label}</p>

              <Icon
                size={17}
                className={item.iconClassName}
                aria-hidden="true"
              />
            </div>

            <p className="mt-2 text-2xl font-semibold tabular-nums text-zinc-100">
              {item.value}
            </p>
          </div>
        );
      })}
    </section>
  );
}
